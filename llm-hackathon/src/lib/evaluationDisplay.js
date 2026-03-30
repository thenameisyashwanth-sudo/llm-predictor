/** @param {string | undefined} verdict */
export function verdictToBullets(verdict, max = 4) {
  if (!verdict || typeof verdict !== 'string') return []
  const parts = verdict
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.slice(0, max)
}

/** @param {Record<string, unknown> | null | undefined} fa */
export function failureAnalysisBullets(fa) {
  if (!fa || typeof fa !== 'object') return []
  const rows = [
    fa.where && { k: 'Where it failed', v: String(fa.where) },
    fa.why && { k: 'Why', v: String(fa.why) },
    fa.conditions && { k: 'When it fails again', v: String(fa.conditions) },
  ].filter(Boolean)
  return rows
}

const RUBRIC_KEYS = ['factuality', 'reasoning', 'completeness', 'hallucination']

export function rubricRows(scoresA, scoresB) {
  return RUBRIC_KEYS.map((key) => ({
    key,
    label: key.charAt(0).toUpperCase() + key.slice(1),
    a: Number(scoresA?.[key] ?? 0),
    b: Number(scoresB?.[key] ?? 0),
    lowerIsBetter: key === 'hallucination',
  }))
}

export { RUBRIC_KEYS }
