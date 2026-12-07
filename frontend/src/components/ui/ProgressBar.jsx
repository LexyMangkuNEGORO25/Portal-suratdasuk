const TONES = {
  brand: 'bg-brand-600',
  blue: 'bg-blue-600',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  purple: 'bg-purple-500',
}

export default function ProgressBar({ value = 0, tone = 'brand', className = '', height = 'h-2' }) {
  const safeValue = Math.max(0, Math.min(Number(value) || 0, 100))
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height} ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${TONES[tone] || TONES.brand}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  )
}
