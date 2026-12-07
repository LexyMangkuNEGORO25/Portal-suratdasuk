const TONES = {
  blue: {
    icon: 'bg-blue-50 text-blue-600 ring-blue-100',
    bar: 'from-blue-600 to-sky-400',
    text: 'text-blue-700',
  },
  emerald: {
    icon: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    bar: 'from-emerald-600 to-teal-400',
    text: 'text-emerald-700',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-600 ring-amber-100',
    bar: 'from-amber-500 to-orange-400',
    text: 'text-amber-700',
  },
  rose: {
    icon: 'bg-rose-50 text-rose-600 ring-rose-100',
    bar: 'from-rose-500 to-pink-400',
    text: 'text-rose-700',
  },
  indigo: {
    icon: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    bar: 'from-indigo-600 to-violet-400',
    text: 'text-indigo-700',
  },
  purple: {
    icon: 'bg-purple-50 text-purple-600 ring-purple-100',
    bar: 'from-purple-600 to-fuchsia-400',
    text: 'text-purple-700',
  },
}

export default function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'blue',
  className = '',
}) {
  const theme = TONES[tone] || TONES.blue

  return (
    <div className={`card relative overflow-hidden p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${theme.icon}`}>
          {Icon ? <Icon size={21} strokeWidth={1.9} /> : null}
        </span>
      </div>
      {subtitle ? <p className="mt-2.5 text-xs leading-5 text-slate-500">{subtitle}</p> : null}
      <div className={`absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r ${theme.bar} opacity-75`} />
    </div>
  )
}
