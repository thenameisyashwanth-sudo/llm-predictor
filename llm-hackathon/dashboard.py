"""
Person 3 — LLM Evaluation Streamlit dashboard.
Loads results.json (from pipeline + consensus) and shows four panels.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import streamlit as st

RESULTS_PATH = Path(__file__).resolve().parent / "results.json"
DEFAULT_JUDGE_WEIGHT = 0.5
DEFAULT_CONSENSUS_WEIGHT = 0.5


def load_results(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def judge_score(scores: dict) -> float:
    return (
        scores["factuality"]
        + scores["reasoning"]
        + scores["completeness"]
        + (10 - scores["hallucination"])
    ) / 4


def tag_failure(row: pd.Series, model: str) -> str:
    s = row[f"scores_{model}"]
    tags: list[str] = []
    if s["reasoning"] < 5:
        tags.append("reasoning failure")
    if s["hallucination"] > 6:
        tags.append("hallucination")
    if row["difficulty"] == "hard" and row[f"judge_{model}"] < 5:
        tags.append("complexity breakdown")
    return ", ".join(tags) if tags else "none"


def enrich_dataframe(raw: list[dict]) -> pd.DataFrame:
    df = pd.DataFrame(raw)
    if df.empty:
        return df

    for col in ("consensus_score_a", "consensus_score_b", "contested"):
        if col not in df.columns:
            if col == "contested":
                df[col] = False
            else:
                df[col] = 0

    df["judge_a"] = df["scores_a"].apply(judge_score)
    df["judge_b"] = df["scores_b"].apply(judge_score)

    w_j = st.session_state.get("weight_judge", DEFAULT_JUDGE_WEIGHT)
    w_c = st.session_state.get("weight_consensus", DEFAULT_CONSENSUS_WEIGHT)
    df["final_a"] = w_j * df["judge_a"] * 10 + w_c * df["consensus_score_a"]
    df["final_b"] = w_j * df["judge_b"] * 10 + w_c * df["consensus_score_b"]

    df["failures_a"] = df.apply(lambda r: tag_failure(r, "a"), axis=1)
    df["failures_b"] = df.apply(lambda r: tag_failure(r, "b"), axis=1)
    return df


def main() -> None:
    st.set_page_config(
        page_title="LLM Evaluation Dashboard",
        layout="wide",
        initial_sidebar_state="expanded",
    )

    st.title("LLM Evaluation Dashboard")
    st.caption("We don't score LLMs. We diagnose them — where they fail, why, and whether peers agree.")

    with st.sidebar:
        st.header("Evaluation weights")
        st.session_state["weight_judge"] = st.slider(
            "Judge weight",
            0.0,
            1.0,
            DEFAULT_JUDGE_WEIGHT,
            0.05,
            help="Blended with consensus: Final = w_j×(judge×10) + w_c×consensus (0–100).",
        )
        st.session_state["weight_consensus"] = 1.0 - st.session_state["weight_judge"]
        st.caption(f"Consensus weight: **{st.session_state['weight_consensus']:.2f}**")

        results_path = st.text_input("results.json path", value=str(RESULTS_PATH))

    path = Path(results_path)
    raw = load_results(path)

    if not raw:
        st.warning(
            f"No data at `{path}`. Run `pipeline.py` then `consensus.py`, or place a valid **results.json** beside **dashboard.py**."
        )
        st.stop()

    df = enrich_dataframe(raw)

    # Section 1 — Leaderboard
    st.header("Model leaderboard")
    col1, col2, col3 = st.columns(3)
    col1.metric("Model A (e.g. Haiku) — final", round(df["final_a"].mean(), 1))
    col2.metric("Model B (e.g. Sonnet) — final", round(df["final_b"].mean(), 1))
    col3.metric("Questions", len(df))

    # Section 2 — Category breakdown
    st.header("Score by category")
    category_scores = df.groupby("category", observed=True)[["judge_a", "judge_b"]].mean()
    if not category_scores.empty:
        st.bar_chart(category_scores)
    else:
        st.info("No categories to chart.")

    # Section 3 — Failure analysis (rows where model A is tagged; both columns shown)
    st.header("Failure analysis")
    failures = df.loc[
        df["failures_a"] != "none",
        ["question", "category", "difficulty", "failures_a", "failures_b"],
    ]
    if failures.empty:
        st.success("No failure tags on this run.")
    else:
        st.dataframe(failures, use_container_width=True, hide_index=True)

    # Section 4 — Contested questions
    st.header("Contested questions")
    if "contested" in df.columns and df["contested"].any():
        contested = df.loc[df["contested"] == True, ["question", "category", "difficulty"]]
        st.dataframe(contested, use_container_width=True, hide_index=True)
    else:
        st.info("No contested flags in results (or consensus not run yet).")

    with st.expander("Raw results preview"):
        st.dataframe(df, use_container_width=True)


if __name__ == "__main__":
    main()
