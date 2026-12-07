import { getStatusMeta, TONE_CLASSES } from '../../utils/status'

export function Badge({ tone = 'slate', children, className = '', dot = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${TONE_CLASSES[tone] || TONE_CLASSES.slate} ${className}`}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  )
}

export default function StatusBadge({ status, className = '' }) {
  const meta = getStatusMeta(status)
  return (
    <Badge tone={meta.tone} dot className={className}>
      {meta.label}
    </Badge>
  )
}
