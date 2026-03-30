const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

async function parseError(res) {
  try {
    const j = await res.json()
    const d = j.detail
    if (typeof d === 'string') return d
    if (Array.isArray(d)) return d.map((x) => x.msg || JSON.stringify(x)).join('; ')
    return JSON.stringify(j)
  } catch {
    return res.statusText
  }
}

export async function evaluate(question, category) {
  const res = await fetch(`${BASE}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, category }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function getResults() {
  const res = await fetch(`${BASE}/results`)
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function getCsvData() {
  const res = await fetch(`${BASE}/csv-data`)
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}
