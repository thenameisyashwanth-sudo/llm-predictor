export default function AgreementBadge({ label, strength }) {
  const s = String(strength || '').toLowerCase()
  let cls =
    'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset '
  if (s === 'strong') cls += 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40'
  else if (s === 'moderate') cls += 'bg-amber-500/15 text-amber-200 ring-amber-500/40'
  else if (s === 'weak') cls += 'bg-rose-500/15 text-rose-300 ring-rose-500/50'
  else cls += 'bg-slate-700/50 text-slate-400 ring-slate-600'

  return (
    <span className={cls}>
      {label}: {strength || '—'}
    </span>
  )
}
