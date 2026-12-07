import { HeartPulse } from 'lucide-react'

export default function BrandLogo({ light = false, compact = false, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className={`relative grid shrink-0 place-items-center rounded-2xl ${
          compact ? 'h-10 w-10' : 'h-11 w-11'
        } ${
          light
            ? 'bg-white/10 text-white ring-1 ring-white/20 shadow-inner'
            : 'bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-lg shadow-brand-900/20'
        }`}
      >
        <HeartPulse size={compact ? 20 : 22} strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
      </div>
      <div className="min-w-0">
        <p
          className={`truncate text-[13px] font-extrabold uppercase tracking-[0.16em] ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          Portal Satu Pintu
        </p>
        <p className={`mt-0.5 truncate text-[11px] ${light ? 'text-blue-100/70' : 'text-slate-500'}`}>
          UPT Puskesmas Dasuk
        </p>
      </div>
    </div>
  )
}
