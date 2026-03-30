import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getResults } from '../api'
import AgreementBadge from '../components/AgreementBadge'
import CircularProgress from '../components/CircularProgress'

function scoreRows(sa, sb) {
  const keys = ['factuality', 'reasoning', 'completeness', 'hallucination']
  return keys.map((k) => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    A: Number(sa?.[k] ?? 0),
    B: Number(sb?.[k] ?? 0),
  }))
}

function overallWinnerStats(rows) {
  let a = 0
  let b = 0
  let tie = 0
  for (const r of rows) {
    const w = String(r.winner ?? 'tie').toLowerCase()
    if (w === 'a') a += 1
    else if (w === 'b') b += 1
    else tie += 1
  }
  let label = 'Tie'
  if (a > b && a >= tie) label = 'Model A (Mistral Small)'
  else if (b > a && b >= tie) label = 'Model B (Mistral Large)'
  return { label, counts: { a, b, tie } }
}

function aggregateInsights(rows) {
  let contested = 0
  let secondPassStable = 0
  let secondPassUnstable = 0
  let secondPassErrors = 0
  for (const r of rows) {
    if (r.contested) contested += 1
    const sp = r.judge_second_pass
    if (!sp || sp.error) {
      if (sp?.error) secondPassErrors += 1
      continue
    }
    if (sp.winner_stable === true) secondPassStable += 1
    else if (sp.winner_stable === false) secondPassUnstable += 1
  }
  return { contested, secondPassStable, secondPassUnstable, secondPassErrors }
}

export default function Dashboard() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await getResults()
        if (!cancelled) {
          setRows(Array.isArray(data) ? data : [])
          if (data?.length) setSelectedId(data[data.length - 1].id)
        }
      } catch (e) {
        if (!cancelled) setError(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const selected = useMemo(() => {
    if (!rows.length) return null
    if (selectedId != null) {
      const found = rows.find((r) => r.id === selectedId)
      if (found) return found
    }
    return rows[rows.length - 1]
  }, [rows, selectedId])

  const stats = useMemo(() => overallWinnerStats(rows), [rows])
  const insights = useMemo(() => aggregateInsights(rows), [rows])
  const chartData = selected ? scoreRows(selected.scores_a, selected.scores_b) : []

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-400">
        Loading results…
      </div>
    )
  }
  if (error) {
    return <div className="text-rose-400">Failed to load: {error}</div>
  }
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center text-slate-400">
        No evaluations yet. Run a question from <strong className="text-slate-200">Chat</strong>.
      </div>
    )
  }

  const fa = selected?.failure_analysis || {}

  return (
    <div className="flex flex-col gap-8">
      <div className="rounded-2xl border border-sky-500/30 bg-gradient-to-r from-sky-950/80 to-slate-900/80 px-6 py-5">
        <p className="text-xs font-medium uppercase tracking-wider text-sky-400/90">
          Overall leader (by Star verdicts)
        </p>
        <p className="mt-1 text-2xl font-bold text-white">{stats.label}</p>
        <p className="mt-2 text-sm text-slate-400">
          Wins — A: {stats.counts.a} · B: {stats.counts.b} · Tie: {stats.counts.tie}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Contested runs</p>
          <p className="mt-1 text-2xl font-bold text-amber-200">{insights.contested}</p>
          <p className="mt-1 text-xs text-slate-500">Low agreement or conflicting signals</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Ties (all runs)</p>
          <p className="mt-1 text-2xl font-bold text-slate-200">{stats.counts.tie}</p>
          <p className="mt-1 text-xs text-slate-500">Judge picked no single winner</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">2nd pass · stable</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">{insights.secondPassStable}</p>
          <p className="mt-1 text-xs text-slate-500">Contested runs where both judge passes agreed</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">2nd pass · unstable</p>
          <p className="mt-1 text-2xl font-bold text-rose-300">{insights.secondPassUnstable}</p>
          <p className="mt-1 text-xs text-slate-500">Winner differed between runs — review rubric</p>
        </div>
      </div>
      {insights.secondPassErrors > 0 && (
        <p className="text-xs text-rose-400/90">
          Second pass failed on {insights.secondPassErrors} run(s) — see stored error on those rows.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-400" htmlFor="run-select">
          View run
        </label>
        <select
          id="run-select"
          value={selected?.id ?? ''}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
        >
          {[...rows].reverse().map((r) => (
            <option key={r.id} value={r.id}>
              #{r.id} — {r.category} — {String(r.question).slice(0, 48)}
              {String(r.question).length > 48 ? '…' : ''}
            </option>
          ))}
        </select>
      </div>

      {selected && (
        <>
          <div
            className={`grid gap-4 rounded-2xl border p-4 md:grid-cols-2 ${
              selected.contested
                ? 'border-rose-500/60 bg-rose-950/20'
                : 'border-slate-800 bg-slate-900/40'
            }`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-sky-300">Model A</h2>
                {String(selected.winner || '').toLowerCase() === 'a' && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                    Winner
                  </span>
                )}
              </div>
              <AgreementBadge label="Agreement" strength={selected.agreement_strength_a} />
              <CircularProgress
                value={selected.consensus_score_a}
                label="Model A"
                accent="sky"
              />
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-violet-300">Model B</h2>
                {String(selected.winner || '').toLowerCase() === 'b' && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
                    Winner
                  </span>
                )}
              </div>
              <AgreementBadge label="Agreement" strength={selected.agreement_strength_b} />
              <CircularProgress
                value={selected.consensus_score_b}
                label="Model B"
                accent="emerald"
              />
            </div>
            {selected.contested && (
              <div className="md:col-span-2 rounded-lg border border-rose-500/50 bg-rose-950/40 px-3 py-2 text-center text-sm font-medium text-rose-200">
                Contested — both answers disputed or low peer confidence
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-300">Score breakdown (0–10)</h3>
            <div className="h-72 w-full rounded-xl border border-slate-800 bg-slate-900/30 p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis domain={[0, 10]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="A" name="Model A" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="B" name="Model B" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Lower hallucination score is better (less fabricated content).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
            <h3 className="text-sm font-semibold text-slate-200">Failure analysis</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-slate-500">Where</dt>
                <dd className="text-slate-200">{fa.where || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Why</dt>
                <dd className="text-slate-200">{fa.why || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Conditions</dt>
                <dd className="text-slate-200">{fa.conditions || '—'}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
            <h3 className="text-sm font-semibold text-slate-200">Diagnostic verdict</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{selected.verdict || '—'}</p>
          </div>
        </>
      )}

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-300">History</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-900/80 text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">Time</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 font-medium">Winner</th>
                <th className="px-3 py-2 font-medium">Question</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {[...rows].reverse().map((r) => (
                <tr
                  key={r.id}
                  className={
                    r.contested ? 'bg-rose-950/25' : 'bg-slate-950/40 hover:bg-slate-900/60'
                  }
                >
                  <td className="px-3 py-2 font-mono text-slate-300">{r.id}</td>
                  <td className="px-3 py-2 text-slate-400">
                    {r.timestamp ? String(r.timestamp).slice(0, 19).replace('T', ' ') : '—'}
                  </td>
                  <td className="px-3 py-2">{r.category}</td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        r.contested
                          ? 'font-semibold text-rose-300'
                          : 'text-slate-200'
                      }
                    >
                      {String(r.winner ?? 'tie').toUpperCase()}
                      {r.contested ? ' · contested' : ''}
                    </span>
                  </td>
                  <td className="max-w-md truncate px-3 py-2 text-slate-300">{r.question}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
