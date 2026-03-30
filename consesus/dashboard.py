"""
Streamlit dashboard: reads results.json (pipeline + consensus) and compares Model A vs B.
Run: streamlit run dashboard.py
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import streamlit as st

RESULTS_PATH = Path(__file__).resolve().parent / "results.json"

BADGE_STRONG = "#1b5e20"
BADGE_MODERATE = "#e65100"
BADGE_WEAK = "#b71c1c"
BADGE_NEUTRAL = "#546e7a"


def load_results(path: Path) -> list[dict]:
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def row_title(entry: dict) -> str:
    fn = entry.get("function_name")
    if fn:
        return str(fn)
    qid = entry.get("id")
    if qid is not None:
        return f"Question #{qid}"
    q = entry.get("question", "")
    return (q[:72] + "…") if len(q) > 72 else q or "(untitled)"


def badge_html(label: str, strength: str | None) -> str:
    if not strength:
        color = BADGE_NEUTRAL
        text = "—"
    else:
        s = strength.lower()
        if s == "strong":
            color = BADGE_STRONG
        elif s == "moderate":
            color = BADGE_MODERATE
        else:
            color = BADGE_WEAK
        text = strength
    return (
        f'<span style="display:inline-block;margin-right:6px;margin-bottom:4px;'
        f"background:{color};color:#fff;padding:4px 10px;border-radius:999px;"
        f'font-size:0.85rem;font-weight:600;">{label}: {text}</span>'
    )


def overall_winner(results: list[dict]) -> tuple[str, float, float]:
    """Return (winner_label, avg_consensus_a, avg_consensus_b)."""
    if not results:
        return ("No data", 0.0, 0.0)
    sa = sum(float(r.get("consensus_score_a", 0) or 0) for r in results)
    sb = sum(float(r.get("consensus_score_b", 0) or 0) for r in results)
    n = len(results)
    ma, mb = sa / n, sb / n
    if ma > mb:
        return ("Model A", ma, mb)
    if mb > ma:
        return ("Model B", ma, mb)
    return ("Tie", ma, mb)


def judge_avg(scores: dict | None) -> float:
    if not scores:
        return 0.0
    try:
        return (
            float(scores.get("factuality", 0))
            + float(scores.get("reasoning", 0))
            + float(scores.get("completeness", 0))
            + (10.0 - float(scores.get("hallucination", 0)))
        ) / 4.0
    except (TypeError, ValueError):
        return 0.0


def main() -> None:
    st.set_page_config(
        page_title="Model A vs B — Results",
        layout="wide",
        initial_sidebar_state="expanded",
    )

    st.markdown(
        """
        <style>
        .winner-banner {
            background: linear-gradient(90deg, #1565c0 0%, #0d47a1 100%);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            margin-bottom: 1.5rem;
            font-size: 1.25rem;
            font-weight: 700;
        }
        </style>
        """,
        unsafe_allow_html=True,
    )

    with st.sidebar:
        st.header("Data")
        results_path = st.text_input("results.json path", value=str(RESULTS_PATH))
        path = Path(results_path)

    raw = load_results(path)
    if not raw:
        st.warning(f"No data at `{path}`. Add **results.json** next to **dashboard.py** or run **consensus.py**.")
        st.stop()

    winner, avg_a, avg_b = overall_winner(raw)
    j_a = sum(judge_avg(r.get("scores_a")) for r in raw) / len(raw)
    j_b = sum(judge_avg(r.get("scores_b")) for r in raw) / len(raw)

    st.markdown(
        f'<div class="winner-banner">Overall winner (by mean consensus score): **{winner}**'
        f" — A avg: **{avg_a:.1f}** · B avg: **{avg_b:.1f}**"
        f" &nbsp;|&nbsp; Judge composite (mean): A **{j_a:.2f}** · B **{j_b:.2f}**</div>",
        unsafe_allow_html=True,
    )

    st.subheader("Per-function comparison")
    st.caption("Contested items are highlighted in red. Consensus scores are peer (Star LLM) agreement confidence.")

    for i, entry in enumerate(raw):
        contested = bool(entry.get("contested", False))
        title = row_title(entry)
        cat = entry.get("category", "—")
        diff = entry.get("difficulty", "—")
        ca = float(entry.get("consensus_score_a", 0) or 0)
        cb = float(entry.get("consensus_score_b", 0) or 0)

        if contested:
            st.markdown(
                f'<div style="background:#ffebee;border:2px solid #c62828;border-radius:10px;padding:12px 16px;margin-bottom:8px;">'
                f'<strong style="color:#b71c1c;">CONTESTED</strong> · {title} · <code>{cat}</code> · <code>{diff}</code></div>',
                unsafe_allow_html=True,
            )
        else:
            st.markdown(f"**{title}** · `{cat}` · `{diff}`")

        b1, b2 = st.columns(2)
        with b1:
            st.markdown("**Model A**")
            st.markdown(badge_html("Agreement", entry.get("agreement_strength_a")), unsafe_allow_html=True)
        with b2:
            st.markdown("**Model B**")
            st.markdown(badge_html("Agreement", entry.get("agreement_strength_b")), unsafe_allow_html=True)

        st.markdown("**Consensus scores (A vs B)**")
        st.bar_chart(
            pd.DataFrame(
                {"Model A": [ca], "Model B": [cb]},
                index=["Peer consensus"],
            ),
            height=200,
        )

        sa = entry.get("scores_a") or {}
        sb = entry.get("scores_b") or {}
        dims = ["factuality", "reasoning", "completeness", "hallucination"]
        breakdown = pd.DataFrame(
            {
                "Model A": [float(sa.get(d, 0) or 0) for d in dims],
                "Model B": [float(sb.get(d, 0) or 0) for d in dims],
            },
            index=[d.capitalize() for d in dims],
        )
        st.markdown("**Judge breakdown** (factuality, reasoning, completeness, hallucination — lower hallucination is better)")
        st.bar_chart(breakdown, height=260)

        with st.expander("Answers & consensus reasons"):
            st.write("**Question**", entry.get("question", ""))
            col_a, col_b = st.columns(2)
            with col_a:
                st.write("**Answer A**", entry.get("answer_a", ""))
                st.json(entry.get("consensus_a", {}))
            with col_b:
                st.write("**Answer B**", entry.get("answer_b", ""))
                st.json(entry.get("consensus_b", {}))

        st.divider()

    with st.expander("Raw JSON preview"):
        st.code(json.dumps(raw, indent=2)[:12000], language="json")


if __name__ == "__main__":
    main()
