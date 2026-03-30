import { useMemo, useState } from 'react'
import EvaluationResult from '@/components/EvaluationResult'
import { evaluate } from '../api'

const categories = [
  { value: 'math', label: 'Math' },
  { value: 'logic', label: 'Logic' },
  { value: 'language', label: 'Language' },
]

function evalModeCopy(category) {
  switch (category) {
    case 'math':
      return {
        title: 'Math mode',
        detail:
          'CSV function ground truth is attached for the judge so numeric answers can be checked against data.',
      }
    case 'logic':
      return {
        title: 'Logic mode',
        detail: 'No CSV ground truth — the judge evaluates reasoning consistency only.',
      }
    case 'language':
      return {
        title: 'Language mode',
        detail: 'No CSV ground truth — the judge evaluates clarity, relevance, and quality.',
      }
    default:
      return { title: 'Evaluation', detail: '' }
  }
}

export default function Chat() {
  const [question, setQuestion] = useState('')
  const [category, setCategory] = useState('math')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const mode = useMemo(() => evalModeCopy(category), [category])

  async function onSubmit(e) {
    e.preventDefault()
    if (!question.trim() || loading) return
    setError(null)
    setLoading(true)
    setResult(null)
    try {
      const data = await evaluate(question.trim(), category)
      setResult(data.result)
    } catch (err) {
      setError(err.message || 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Evaluate</h1>
        <p className="mt-2 text-base font-medium text-slate-200">
          We don&apos;t only pick A or B — we show{' '}
          <span className="text-amber-200/95">when the judge is unsure</span>,{' '}
          <span className="text-sky-200/95">why</span>, and{' '}
          <span className="text-violet-200/95">what could fail again</span>.
        </p>
        <p className="mt-2 text-sm text-slate-400">
          Two Mistral models answer in parallel; the independent Groq judge scores both, flags contested
          runs, and returns structured failure analysis.
        </p>
      </div>

      <div className="rounded-xl border border-sky-500/30 bg-sky-950/25 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-sky-400/90">{mode.title}</p>
        <p className="mt-1 text-sm text-slate-300">{mode.detail}</p>
      </div>

      <details className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-sm text-slate-400 open:border-slate-700">
        <summary className="cursor-pointer select-none font-medium text-slate-300">
          2-minute demo script (for judges)
        </summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-400">
          <li>
            Choose <strong className="text-slate-300">Math</strong>, ask a question that relates to patterns
            or functions (ground truth CSVs help the judge).
          </li>
          <li>
            Run again with <strong className="text-slate-300">Language</strong> — show a subtle wording
            question where A/B differ.
          </li>
          <li>
            Point at <strong className="text-slate-300">Outcome</strong>, <strong>Key takeaways</strong>, and{' '}
            <strong>Contested</strong> / second pass when it appears.
          </li>
          <li>
            Open <strong className="text-slate-300">Dashboard</strong> for aggregate wins and history.
          </li>
        </ol>
      </details>

      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-xl shadow-black/40"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-400">Category</span>
          <div className="flex gap-2">
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  category === c.value
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={4}
          placeholder="Type your question…"
          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
        />

        <div className="flex items-center justify-between gap-4">
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-900/40 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading && (
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            {loading ? 'Evaluating…' : 'Submit'}
          </button>
          {error && <p className="text-sm text-rose-400">{error}</p>}
        </div>
      </form>

      <EvaluationResult result={result} />
    </div>
  )
}
