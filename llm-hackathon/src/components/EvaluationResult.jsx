import {
  failureAnalysisBullets,
  rubricRows,
  verdictToBullets,
} from '@/lib/evaluationDisplay'

function formatTs(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    return d.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    })
  } catch {
    return String(iso)
  }
}

export default function EvaluationResult({ result }) {
  if (!result) return null

  const winner = String(result.winner ?? 'tie').toLowerCase()
  const contested = Boolean(result.contested)
  const ca = result.consensus_a || {}
  const cb = result.consensus_b || {}
  const confA = Number(ca.confidence ?? 0)
  const confB = Number(cb.confidence ?? 0)
  const fa = result.failure_analysis || {}

  const verdictBullets = verdictToBullets(result.verdict, 4)
  const faBullets = failureAnalysisBullets(fa)
  const rows = rubricRows(result.scores_a, result.scores_b)

  const second = result.judge_second_pass

  return (
    <div className="flex flex-col gap-6">
      {/* 1 — Outcome strip */}
      <div
        className={`rounded-2xl border p-5 ${
          contested
            ? 'border-amber-500/50 bg-gradient-to-br from-amber-950/50 to-slate-900/80'
            : 'border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 to-slate-900/80'
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Outcome
        </p>
        {contested ? (
          <>
            <p className="mt-2 text-2xl font-bold text-amber-200">Contested</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Peer consensus signals disagree or both have low confidence — treat the declared winner
              as <span className="font-medium text-amber-100/90">directional</span>, not ground truth.
              Human review is ideal when stakes are high.
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Judge consensus confidence:{' '}
              <span className="text-slate-200">
                A {Math.round(confA)}% · B {Math.round(confB)}%
              </span>
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Declared winner (run 1, directional):{' '}
              <span className="font-mono text-slate-300">{String(result.winner ?? 'tie').toUpperCase()}</span>
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-2xl font-bold text-white">
              {winner === 'tie' && 'Tie'}
              {winner === 'a' && 'Winner: Model A'}
              {winner === 'b' && 'Winner: Model B'}
            </p>
            {winner !== 'tie' && (
              <p className="mt-2 text-sm text-slate-400">
                Star judge verdict (run 1) · peer confidence A {Math.round(confA)}% · B{' '}
                {Math.round(confB)}%
              </p>
            )}
            {winner === 'tie' && (
              <p className="mt-2 text-sm text-slate-400">
                No single winner — peer confidence A {Math.round(confA)}% · B {Math.round(confB)}%
              </p>
            )}
          </>
        )}
      </div>

      {/* Reproducibility */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reproducibility</p>
        <dl className="mt-2 grid gap-1 text-slate-300 sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Run time (UTC)</dt>
            <dd className="font-mono text-xs text-slate-200">{formatTs(result.timestamp)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Run ID</dt>
            <dd className="font-mono text-xs text-slate-200">#{result.id}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Competitors</dt>
            <dd>
              <span className="text-sky-300">A</span>{' '}
              <span className="font-mono text-xs text-slate-400">
                {result.competitors?.model_a ?? 'mistral-small-latest'}
              </span>
              <span className="mx-2 text-slate-600">vs</span>
              <span className="text-violet-300">B</span>{' '}
              <span className="font-mono text-xs text-slate-400">
                {result.competitors?.model_b ?? 'mistral-large-latest'}
              </span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Judge</dt>
            <dd className="font-mono text-xs text-slate-300">
              {result.judge?.provider ?? 'groq'} · {result.judge?.model ?? 'llama-3.3-70b-versatile'}
              {result.judge?.temperature != null && (
                <span className="text-slate-500"> · temp {result.judge.temperature}</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Key takeaways */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="text-sm font-semibold text-slate-200">Key takeaways</h2>
        <ul className="mt-3 list-inside list-disc space-y-2 text-sm leading-relaxed text-slate-300">
          {verdictBullets.map((line, i) => (
            <li key={`v-${i}`}>{line}</li>
          ))}
          {faBullets.map((row, i) => (
            <li key={`f-${i}`}>
              <span className="font-medium text-slate-200">{row.k}:</span> {row.v}
            </li>
          ))}
          {!verdictBullets.length && !faBullets.length && (
            <li className="list-none text-slate-500">No structured bullets — see diagnostic verdict below.</li>
          )}
        </ul>
      </div>

      {/* Second pass stability (contested only) */}
      {second && !second.error && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            second.winner_stable
              ? 'border-sky-500/40 bg-sky-950/30 text-sky-100'
              : 'border-rose-500/40 bg-rose-950/30 text-rose-100'
          }`}
        >
          <p className="font-semibold">Second judge pass (contested runs)</p>
          <p className="mt-1 text-slate-300">
            Run 1 winner: <span className="font-mono">{String(second.winner_run1 ?? '—')}</span> · Run 2
            winner: <span className="font-mono">{String(second.winner_run2 ?? '—')}</span>
          </p>
          <p className="mt-2">
            {second.winner_stable ? (
              <span className="text-emerald-300">Stable — both runs agree on the winner.</span>
            ) : (
              <span className="text-amber-200">
                Unstable — winners differ between runs; rely on rubric and your own judgment.
              </span>
            )}
          </p>
        </div>
      )}
      {second?.error && (
        <div className="rounded-xl border border-rose-800/60 bg-rose-950/20 px-4 py-3 text-sm text-rose-200">
          {second.error}
        </div>
      )}

      <p className="text-xs leading-relaxed text-slate-500">
        <strong className="font-medium text-slate-400">Limitation:</strong> LLM judges can be biased or
        inconsistent. Contested runs flag uncertainty; they are not a substitute for human review when
        decisions matter.
      </p>

      {/* Rubric */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
        <h2 className="text-sm font-semibold text-slate-200">Rubric (0–10, same axes for both)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Lower hallucination is better; other dimensions, higher is better.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400">
                <th className="py-2 pr-4 font-medium">Dimension</th>
                <th className="py-2 pr-4 font-medium text-sky-300">A</th>
                <th className="py-2 font-medium text-violet-300">B</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="py-2.5 pr-4 text-slate-300">
                    {r.label}
                    {r.lowerIsBetter && (
                      <span className="ml-1 text-xs text-slate-500">(lower better)</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-sky-200">{r.a}</td>
                  <td className="py-2.5 font-mono text-violet-200">{r.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Peer consensus */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-sky-500/25 bg-slate-900/50 p-4">
          <h3 className="text-sm font-semibold text-sky-300">Judge consensus · A</h3>
          <p className="mt-1 text-xs uppercase text-slate-500">{String(ca.verdict ?? '—')}</p>
          <p className="mt-2 text-2xl font-bold text-white">{Math.round(confA)}%</p>
          <p className="mt-2 text-sm text-slate-400">{ca.reason || '—'}</p>
        </div>
        <div className="rounded-xl border border-violet-500/25 bg-slate-900/50 p-4">
          <h3 className="text-sm font-semibold text-violet-300">Judge consensus · B</h3>
          <p className="mt-1 text-xs uppercase text-slate-500">{String(cb.verdict ?? '—')}</p>
          <p className="mt-2 text-2xl font-bold text-white">{Math.round(confB)}%</p>
          <p className="mt-2 text-sm text-slate-400">{cb.reason || '—'}</p>
        </div>
      </div>

      {/* Full diagnostic */}
      {result.verdict ? (
        <div className="rounded-2xl border border-amber-900/40 bg-amber-950/15 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-amber-200/90">
            Full diagnostic verdict
          </h2>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
            {result.verdict}
          </p>
        </div>
      ) : null}

      {/* Answers */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-sky-300">
              Answer A
              <span className="ml-1 font-normal text-slate-500">
                ({result.competitors?.model_a ?? 'mistral-small-latest'})
              </span>
            </h2>
            {winner === 'a' && !contested && (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300">
                Winner
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{result.answer_a}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-violet-300">
              Answer B
              <span className="ml-1 font-normal text-slate-500">
                ({result.competitors?.model_b ?? 'mistral-large-latest'})
              </span>
            </h2>
            {winner === 'b' && !contested && (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300">
                Winner
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{result.answer_b}</p>
        </div>
      </div>
    </div>
  )
}
