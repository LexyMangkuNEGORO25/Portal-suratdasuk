export default function InfoRow({ label, value, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm font-medium leading-6 text-slate-700">{value || '-'}</dd>
    </div>
  )
}
