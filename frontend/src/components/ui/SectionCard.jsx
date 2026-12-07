export default function SectionCard({
  title,
  description,
  icon: Icon,
  action,
  children,
  className = '',
  bodyClassName = '',
  noPadding = false,
}) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            {Icon ? (
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                <Icon size={16} />
              </span>
            ) : null}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900">{title}</h2>
              {description ? (
                <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
              ) : null}
            </div>
          </div>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </div>
      )}
      <div className={noPadding ? '' : `p-5 ${bodyClassName}`}>{children}</div>
    </section>
  )
}
