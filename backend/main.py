"""
FastAPI backend: Mistral AI (Model A & B) + Groq Star LLM evaluation.
"""
from __future__ import annotations

import asyncio
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
from mistralai.client import Mistral
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
RESULTS_PATH = BASE_DIR / "results.json"

try:
    from dotenv import load_dotenv

    load_dotenv(BASE_DIR / ".env")
except ImportError:
    pass

MODEL_A = "mistral-small-latest"
MODEL_B = "mistral-large-latest"
STAR_MODEL = "llama-3.3-70b-versatile"

CSV_FILES = [
    "function1_linear.csv",
    "function2_quadratic.csv",
    "function3_linear_periodic.csv",
    "function4_oscillating_decay.csv",
    "function5_rational.csv",
]

app = FastAPI(title="LLM Evaluation API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _require_env(name: str) -> str:
    v = os.environ.get(name)
    if not v:
        raise HTTPException(status_code=500, detail=f"Missing environment variable: {name}")
    return v


def load_results() -> list[dict[str, Any]]:
    if not RESULTS_PATH.exists():
        return []
    with RESULTS_PATH.open(encoding="utf-8") as f:
        return json.load(f)


def save_results(rows: list[dict[str, Any]]) -> None:
    RESULTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    with RESULTS_PATH.open("w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def next_id(rows: list[dict[str, Any]]) -> int:
    if not rows:
        return 1
    return max(int(r.get("id", 0) or 0) for r in rows) + 1


def agreement_strength(confidence: float) -> str:
    if confidence > 80:
        return "strong"
    if confidence >= 50:
        return "moderate"
    return "weak"


def consensus_score(verdict: str, confidence: float) -> float:
    if verdict == "agree":
        return float(confidence)
    return 0.0


def build_csv_blob_for_prompt() -> str:
    parts: list[str] = []
    for fname in CSV_FILES:
        path = DATA_DIR / fname
        if not path.exists():
            continue
        df = pd.read_csv(path)
        parts.append(f"=== {fname} ===\n{df.to_csv(index=False)}")
    return "\n".join(parts) if parts else "No ground truth files found."


def parse_star_json(raw: str) -> dict[str, Any]:
    text = raw.strip()
    if "```" in text:
        chunk = text.split("```")[1]
        if chunk.startswith("json"):
            chunk = chunk[4:]
        text = chunk.strip()
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        m = re.search(r"\{[\s\S]*\}", text)
        if m:
            return json.loads(m.group(0))
        raise


class EvaluateIn(BaseModel):
    question: str = Field(..., min_length=1)
    category: str = Field(..., description="math | logic | language")


class EvaluateOut(BaseModel):
    result: dict[str, Any]


def _mistral_message_text(resp: Any) -> str:
    if not getattr(resp, "choices", None):
        return ""
    content = resp.choices[0].message.content
    if content is None:
        return ""
    if isinstance(content, str):
        return content.strip()
    parts: list[str] = []
    for chunk in content:
        t = getattr(chunk, "text", None)
        if t:
            parts.append(t)
    return "".join(parts).strip()


async def mistral_answer(client: Mistral, model: str, question: str) -> str:
    resp = await client.chat.complete_async(
        model=model,
        messages=[{"role": "user", "content": question}],
        max_tokens=4096,
    )
    return _mistral_message_text(resp)


def star_evaluate(
    groq: Groq,
    question: str,
    answer_a: str,
    answer_b: str,
    csv_data: str,
) -> dict[str, Any]:
    prompt = f"""You are the independent judge (Star LLM). You do not compete — you only evaluate the two answers below against the question and any ground truth.

User question:
"{question}"

Model A answered: "{answer_a}"
Model B answered: "{answer_b}"

If this is a math/function question, here is the ground truth data:
{csv_data}

Evaluate both answers and return ONLY this JSON:
{{
  "scores_a": {{
    "factuality": <0-10>,
    "reasoning": <0-10>,
    "completeness": <0-10>,
    "hallucination": <0-10>
  }},
  "scores_b": {{
    "factuality": <0-10>,
    "reasoning": <0-10>,
    "completeness": <0-10>,
    "hallucination": <0-10>
  }},
  "consensus_a": {{
    "verdict": "agree" or "disagree",
    "confidence": <0-100>,
    "reason": "<one sentence>"
  }},
  "consensus_b": {{
    "verdict": "agree" or "disagree",
    "confidence": <0-100>,
    "reason": "<one sentence>"
  }},
  "winner": "A" or "B" or "tie",
  "failure_analysis": {{
    "where": "<where did losing model fail>",
    "why": "<why did it fail>",
    "conditions": "<under what conditions will it fail again>"
  }},
  "verdict": "<one paragraph diagnostic summary>"
}}"""

    resp = groq.chat.completions.create(
        model=STAR_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
        max_tokens=4096,
    )
    raw = (resp.choices[0].message.content or "").strip()
    return parse_star_json(raw)


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "pipeline": {
            "competitors": f"mistral:{MODEL_A} vs {MODEL_B}",
            "judge": f"groq:{STAR_MODEL}",
        },
    }


@app.post("/evaluate", response_model=EvaluateOut)
async def evaluate(body: EvaluateIn) -> EvaluateOut:
    _require_env("MISTRAL_API_KEY")
    _require_env("GROQ_API_KEY")

    category = body.category.strip().lower()
    if category not in ("math", "logic", "language"):
        raise HTTPException(status_code=400, detail="category must be math, logic, or language")

    if category == "math":
        csv_data = build_csv_blob_for_prompt()
    else:
        csv_data = "Not applicable (non-math category). No CSV ground truth required."

    client = Mistral(api_key=os.environ["MISTRAL_API_KEY"])
    q = body.question.strip()

    try:
        answer_a, answer_b = await asyncio.gather(
            mistral_answer(client, MODEL_A, q),
            mistral_answer(client, MODEL_B, q),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Mistral error: {e!s}") from e

    groq = Groq(api_key=os.environ["GROQ_API_KEY"])
    try:
        ev = star_evaluate(groq, q, answer_a, answer_b, csv_data)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Star LLM evaluation error: {e!s}") from e

    ca = ev.get("consensus_a") or {}
    cb = ev.get("consensus_b") or {}
    v_a = str(ca.get("verdict", "disagree")).lower()
    v_b = str(cb.get("verdict", "disagree")).lower()
    conf_a = float(ca.get("confidence", 0) or 0)
    conf_b = float(cb.get("confidence", 0) or 0)

    cs_a = consensus_score(v_a, conf_a)
    cs_b = consensus_score(v_b, conf_b)
    contested = (v_a == "disagree" and v_b == "disagree") or (conf_a < 50 and conf_b < 50)

    judge_second_pass: dict[str, Any] | None = None
    if contested:
        try:
            ev2 = star_evaluate(groq, q, answer_a, answer_b, csv_data)
            w1 = str(ev.get("winner", "tie")).lower()
            w2 = str(ev2.get("winner", "tie")).lower()
            judge_second_pass = {
                "winner_run1": ev.get("winner"),
                "winner_run2": ev2.get("winner"),
                "winner_stable": w1 == w2,
            }
        except Exception as e:
            judge_second_pass = {"error": f"second pass failed: {e!s}"}

    rows = load_results()
    new_id = next_id(rows)
    ts = datetime.now(timezone.utc).isoformat()

    record: dict[str, Any] = {
        "id": new_id,
        "timestamp": ts,
        "question": q,
        "category": category,
        "competitors": {
            "provider": "mistral",
            "model_a": MODEL_A,
            "model_b": MODEL_B,
        },
        "judge": {
            "provider": "groq",
            "model": STAR_MODEL,
            "role": "independent_judge",
            "label": "Star LLM (Groq) — scores, consensus, winner, failure analysis",
            "temperature": 0.2,
        },
        "judge_second_pass": judge_second_pass,
        "answer_a": answer_a,
        "answer_b": answer_b,
        "scores_a": ev.get("scores_a", {}),
        "scores_b": ev.get("scores_b", {}),
        "consensus_a": ca,
        "consensus_b": cb,
        "consensus_score_a": cs_a,
        "consensus_score_b": cs_b,
        "agreement_strength_a": agreement_strength(conf_a),
        "agreement_strength_b": agreement_strength(conf_b),
        "contested": contested,
        "winner": ev.get("winner", "tie"),
        "failure_analysis": ev.get("failure_analysis", {}),
        "verdict": ev.get("verdict", ""),
    }

    rows.append(record)
    save_results(rows)

    return EvaluateOut(result=record)


@app.get("/results")
def get_results() -> list[dict[str, Any]]:
    return load_results()


@app.get("/csv-data")
def get_csv_data() -> dict[str, Any]:
    out: dict[str, Any] = {}
    for fname in CSV_FILES:
        path = DATA_DIR / fname
        if not path.exists():
            continue
        df = pd.read_csv(path)
        rows = df.to_dict(orient="records")
        out[fname.replace(".csv", "")] = {
            "filename": fname,
            "points": [{"x": float(r["x"]), "y": float(r["y"])} for r in rows],
        }
    return out
