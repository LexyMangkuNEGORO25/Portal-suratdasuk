import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary:
    'bg-brand-700 text-white shadow-sm shadow-brand-900/10 hover:bg-brand-800 disabled:bg-brand-700/50',
  secondary:
    'border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  success:
    'bg-emerald-600 text-white shadow-sm shadow-emerald-900/10 hover:bg-emerald-700 disabled:bg-emerald-600/50',
  danger:
    'bg-rose-600 text-white shadow-sm shadow-rose-900/10 hover:bg-rose-700 disabled:bg-rose-600/50',
  warning:
    'bg-amber-500 text-white shadow-sm shadow-amber-900/10 hover:bg-amber-600 disabled:bg-amber-500/50',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:text-slate-400',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:text-brand-400',
}

const SIZES = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-11 gap-2 rounded-xl px-5 text-sm',
  icon: 'h-9 w-9 rounded-xl',
  iconSm: 'h-8 w-8 rounded-lg',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  children,
  type = 'button',
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : null}
      {children}
    </button>
  )
}
