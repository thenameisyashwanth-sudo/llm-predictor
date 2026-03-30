import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getCsvData } from '../api'

const LABELS = {
  function1_linear: 'Linear (y = 2x + 1)',
  function2_quadratic: 'Quadratic',
  function3_linear_periodic: 'Linear + periodic',
  function4_oscillating_decay: 'Oscillating decay',
  function5_rational: 'Rational',
}

export default function GroundTruth() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const d = await getCsvData()
        if (!cancelled) setData(d)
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

  const keys = useMemo(() => (data ? Object.keys(data) : []), [data])

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-slate-400">
        Loading ground truth…
      </div>
    )
  }
  if (error) {
    return <div className="text-rose-400">Failed to load: {error}</div>
  }
  if (!keys.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
        No CSV data returned. Ensure the backend <code className="text-sky-400">/csv-data</code>{' '}
        endpoint is running and CSV files exist under <code className="text-sky-400">backend/data</code>.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold text-white">Ground truth (reference curves)</h1>
        <p className="mt-1 text-sm text-slate-400">
          Five CSVs × 100 points each — used as math-category context for the Star LLM evaluator.
        </p>
      </div>

      <div className="grid gap-8">
        {keys.map((key) => {
          const block = data[key]
          const pts = block?.points || []
          const title = LABELS[key] || key
          return (
            <div
              key={key}
              className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4 shadow-inner shadow-black/20"
            >
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
                <span className="font-mono text-xs text-slate-500">{block?.filename}</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={pts} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="x"
                      type="number"
                      domain={['dataMin', 'dataMax']}
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="y"
                      name="y"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
