import { AlertTriangle, CheckCircle2, Circle, Clock3 } from 'lucide-react'
import { buildSuratTimeline } from '../../utils/dashboard'
import { formatDateTime } from '../../utils/format'

const STATE_STYLES = {
  done: {
    circle: 'border-emerald-200 bg-emerald-50 text-emerald-600',
    line: 'bg-emerald-200',
    title: 'text-slate-800',
  },
  active: {
    circle: 'border-amber-300 bg-amber-50 text-amber-600 ring-4 ring-amber-100',
    line: 'bg-slate-200',
    title: 'text-slate-900',
  },
  revision: {
    circle: 'border-rose-200 bg-rose-50 text-rose-600',
    line: 'bg-rose-200',
    title: 'text-slate-800',
  },
  waiting: {
    circle: 'border-slate-200 bg-slate-50 text-slate-400',
    line: 'bg-slate-200',
    title: 'text-slate-500',
  },
}

function StateIcon({ state }) {
  if (state === 'done') return <CheckCircle2 size={16} />
  if (state === 'active') return <Clock3 size={16} />
  if (state === 'revision') return <AlertTriangle size={16} />
  return <Circle size={15} />
}

export default function ApprovalStepper({ surat }) {
  const { steps } = buildSuratTimeline(surat)

  return (
    <div>
      {steps.map((step, index) => {
        const styles = STATE_STYLES[step.state] || STATE_STYLES.waiting
        const isLast = index === steps.length - 1
        return (
          <div key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!isLast ? (
              <span className={`absolute left-[15px] top-9 h-[calc(100%-2.25rem)] w-px ${styles.line}`} />
            ) : null}
            <span
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${styles.circle}`}
            >
              <StateIcon state={step.state} />
            </span>
            <div className="min-w-0 pb-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className={`text-[13px] font-bold ${styles.title}`}>{step.title}</p>
                {step.state === 'active' ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700">
                    Proses saat ini
                  </span>
                ) : null}
                {step.state === 'revision' ? (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-rose-700">
                    Perlu revisi
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{step.description}</p>
              {step.date ? (
                <p className="mt-1 text-[10px] font-medium text-slate-400">{formatDateTime(step.date)}</p>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
