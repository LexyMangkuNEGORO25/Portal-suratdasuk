import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

export const ToastContext = createContext(null)

const VARIANTS = {
  success: {
    icon: CheckCircle2,
    panel: 'border-emerald-200 bg-white',
    iconClass: 'text-emerald-600 bg-emerald-50',
    title: 'Berhasil',
  },
  error: {
    icon: AlertCircle,
    panel: 'border-rose-200 bg-white',
    iconClass: 'text-rose-600 bg-rose-50',
    title: 'Perlu diperhatikan',
  },
  info: {
    icon: Info,
    panel: 'border-blue-200 bg-white',
    iconClass: 'text-blue-600 bg-blue-50',
    title: 'Informasi',
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const notify = useCallback(
    (message, variant = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }])
      const timer = window.setTimeout(() => remove(id), 4500)
      timers.current.set(id, timer)
      return id
    },
    [remove],
  )

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
      timers.current.clear()
    },
    [],
  )

  const value = useMemo(
    () => ({
      toasts,
      notify,
      success: (message) => notify(message, 'success'),
      error: (message) => notify(message, 'error'),
      info: (message) => notify(message, 'info'),
      remove,
    }),
    [toasts, notify, remove],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:items-end">
        {toasts.map((toast) => {
          const variant = VARIANTS[toast.variant] || VARIANTS.info
          const Icon = variant.icon
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-3.5 shadow-float animate-slide-up ${variant.panel}`}
              role="status"
            >
              <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${variant.iconClass}`}>
                <Icon size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  {variant.title}
                </p>
                <p className="mt-0.5 text-sm font-medium leading-5 text-slate-700">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => remove(toast.id)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup notifikasi"
              >
                <X size={15} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
