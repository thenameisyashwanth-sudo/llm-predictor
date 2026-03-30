const R = 42
const C = 2 * Math.PI * R

export default function CircularProgress({ value, label, accent = 'sky' }) {
  const v = Math.min(100, Math.max(0, Number(value) || 0))
  const offset = C * (1 - v / 100)
  const stroke =
    accent === 'emerald'
      ? '#34d399'
      : accent === 'amber'
        ? '#fbbf24'
        : accent === 'rose'
          ? '#fb7185'
          : '#38bdf8'

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <div className="relative h-28 w-28">
        <svg className="-rotate-90" viewBox="0 0 100 100" width="112" height="112">
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="#1e293b"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pt-1">
          <span className="text-xl font-bold text-white">{Math.round(v)}</span>
        </div>
      </div>
      <span className="text-[11px] text-slate-500">consensus</span>
    </div>
  )
}
