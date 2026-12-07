import { ArrowRight, CircleCheck, FileCheck2, Send, ShieldCheck } from 'lucide-react'
import StatusBadge from '../ui/Badge'

const STEPS = [
  {
    icon: Send,
    title: 'Kepala Klaster',
    description: 'Menyusun dan mengajukan surat dari klaster.',
  },
  {
    icon: FileCheck2,
    title: 'Manajemen/TU (K1)',
    description: 'Memeriksa kelengkapan, format, dan nomor surat.',
  },
  {
    icon: ShieldCheck,
    title: 'Kepala Puskesmas',
    description: 'Memberikan persetujuan akhir dan disposisi.',
  },
]

const STATUSES = ['draft', 'menunggu_tu', 'menunggu_kepala', 'disetujui', 'revisi']

export default function WorkflowBanner() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-emerald-50/50 p-5 shadow-card">
      <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-brand-200/30 blur-2xl" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
              <CircleCheck size={14} />
              Alur Persetujuan Dokumen
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Setiap surat penting melewati pemeriksaan Manajemen/TU sebelum disetujui Kepala Puskesmas.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUSES.map((status) => (
              <StatusBadge key={status} status={status} className="!text-[10px]" />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-stretch">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <div key={step.title} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3 rounded-xl border border-white bg-white/80 px-3.5 py-3 shadow-sm">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-700 text-white shadow-sm">
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-800">
                      <span className="mr-1 text-brand-500">0{index + 1}</span>
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-4 text-slate-500">{step.description}</p>
                  </div>
                </div>
                {index < STEPS.length - 1 ? (
                  <ArrowRight size={16} className="mx-auto hidden shrink-0 text-brand-300 sm:block" />
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
