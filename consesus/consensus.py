"""
Optional batch utility: re-runs *simple* per-answer votes with Groq.

The main app (`backend/main.py` → POST /evaluate) already runs the full **independent judge**
(Star LLM) with scores, winner, verdict, and failure analysis. Prefer that for new data.

This script reads/writes `backend/results.json` and **skips** rows that already have a full
evaluation (`scores_a` + `verdict`) so it does not overwrite API results.
"""
import json
import os
from pathlib import Path

from groq import Groq

BACKEND_RESULTS = Path(__file__).resolve().parent.parent / "backend" / "results.json"


def _load_env_file(path: Path) -> None:
    """Set missing env vars from KEY=VALUE lines (no python-dotenv required)."""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        if not key or key in os.environ:
            continue
        value = value.strip().strip('"').strip("'")
        os.environ[key] = value


_script_dir = Path(__file__).resolve().parent
_load_env_file(_script_dir / ".env")
_load_env_file(_script_dir.parent / "backend" / ".env")

_groq_key = os.environ.get("GROQ_API_KEY")
if not _groq_key:
    raise SystemExit(
        "GROQ_API_KEY is not set.\n"
        "  PowerShell (current session):\n"
        '    $env:GROQ_API_KEY = "your-key-here"\n'
        "  Or create a file named .env in this folder with:\n"
        "    GROQ_API_KEY=your-key-here"
    )

client = Groq(api_key=_groq_key)

STAR_MODEL = "llama-3.3-70b-versatile"  # Strong model as Star LLM


def vote(voter_model, question, answer):
    """Star LLM votes on whether an answer is correct."""
    prompt = f"""You are an expert mathematical evaluator.

A model was given this task:
"{question}"

The model responded:
"{answer}"

Evaluate this response strictly. Return ONLY valid JSON, nothing else.

{{
  "verdict": "agree" or "disagree",
  "confidence": <integer 0-100>,
  "reason": "<one sentence explanation>"
}}"""

    try:
        response = client.chat.completions.create(
            model=voter_model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=200
        )
        raw = response.choices[0].message.content.strip()

        # Clean up markdown if present
        if "```" in raw:
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]

        result = json.loads(raw)
        return result

    except Exception as e:
        print(f"  [Vote error] {e}")
        return {
            "verdict": "disagree",
            "confidence": 0,
            "reason": "parse error or API failure"
        }


def get_agreement_strength(confidence):
    if confidence > 80:
        return "strong"
    elif confidence >= 50:
        return "moderate"
    else:
        return "weak"


def run_consensus(results_path: Path | None = None) -> None:
    path = results_path or BACKEND_RESULTS
    if not path.is_file():
        raise SystemExit(f"No results file at {path}. Run the FastAPI backend and POST /evaluate first.")

    with path.open("r", encoding="utf-8") as f:
        results = json.load(f)

    print(f"Loaded {len(results)} results from {path}. Running simple vote consensus where needed...\n")

    summary = {
        "total_questions": len(results),
        "contested_count": 0,
        "total_consensus_score_a": 0,
        "total_consensus_score_b": 0,
        "skipped_full_judge": 0,
    }

    for i, entry in enumerate(results):
        if entry.get("scores_a") and entry.get("verdict"):
            summary["skipped_full_judge"] += 1
            print(f"[{i+1}/{len(results)}] skip — already has full judge evaluation from API")
            continue

        question = entry.get("question", "")
        answer_a = entry.get("answer_a", "")
        answer_b = entry.get("answer_b", "")

        print(f"[{i+1}/{len(results)}] Evaluating: {entry.get('function_name', question[:40])}")

        print("  Star LLM voting on Model A...")
        vote_a = vote(STAR_MODEL, question, answer_a)

        print("  Star LLM voting on Model B...")
        vote_b = vote(STAR_MODEL, question, answer_b)

        score_a = vote_a["confidence"] if vote_a["verdict"] == "agree" else 0
        score_b = vote_b["confidence"] if vote_b["verdict"] == "agree" else 0

        contested = (
            vote_a["verdict"] == "disagree" and vote_b["verdict"] == "disagree"
        ) or (vote_a["confidence"] < 50 and vote_b["confidence"] < 50)

        entry["consensus_a"] = vote_a
        entry["consensus_b"] = vote_b
        entry["consensus_score_a"] = score_a
        entry["consensus_score_b"] = score_b
        entry["agreement_strength_a"] = get_agreement_strength(vote_a["confidence"])
        entry["agreement_strength_b"] = get_agreement_strength(vote_b["confidence"])
        entry["contested"] = contested

        if contested:
            summary["contested_count"] += 1
        summary["total_consensus_score_a"] += score_a
        summary["total_consensus_score_b"] += score_b

        print(f"  A: {vote_a['verdict']} ({score_a}) | B: {vote_b['verdict']} ({score_b}) | Contested: {contested}\n")

    with path.open("w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    n = summary["total_questions"]
    processed = n - summary["skipped_full_judge"]
    print("=" * 50)
    print("CONSENSUS SUMMARY")
    print("=" * 50)
    print(f"Total rows         : {n}")
    print(f"Skipped (API judge): {summary['skipped_full_judge']}")
    print(f"Contested          : {summary['contested_count']}")
    if processed > 0:
        print(f"Avg Score Model A  : {round(summary['total_consensus_score_a'] / processed, 2)}")
        print(f"Avg Score Model B  : {round(summary['total_consensus_score_b'] / processed, 2)}")
    print("=" * 50)
    print("Consensus completed successfully.")


if __name__ == "__main__":
    run_consensus()