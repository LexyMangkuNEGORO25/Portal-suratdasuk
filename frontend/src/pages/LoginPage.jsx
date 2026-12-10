import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import BrandLogo from '../components/ui/BrandLogo'
import Button from '../components/ui/Button'
import useAuth from '../hooks/useAuth'
import useToast from '../hooks/useToast'
import { formatLongDate } from '../utils/format'

export default function LoginPage() {
  const { user, login, isLoading } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <Loader2 size={18} className="animate-spin text-brand-600" />
          Memeriksa sesi...
        </div>
      </div>
    )
  }

  if (user) return <Navigate to="/dashboard" replace />

  function handleManualChange(setter) {
    return (event) => {
      setter(event.target.value)
      setError('')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    setSubmitting(true)
    try {
      const loggedInUser = await login({ email: trimmedEmail, password })
      const firstName = loggedInUser?.name?.split(',')[0] || 'pengguna'
      toast.success(`Selamat datang, ${firstName}.`)
      navigate('/dashboard', { replace: true })
    } catch (loginError) {
      setError(loginError?.message || 'Login gagal. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen min-h-[100dvh] overflow-x-hidden bg-slate-50 lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-navy-950 via-[#09345a] to-[#0b4f8a] p-8 text-white lg:flex lg:flex-col lg:p-10 xl:p-14">
        <div className="absolute inset-0 bg-grid-pattern opacity-80" />
        <div className="absolute -right-24 top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-brand-400/10 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <BrandLogo light />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200">
            <Sparkles size={12} />
            Sistem Terintegrasi
          </span>
        </div>

        <div className="relative my-auto max-w-xl py-8 xl:py-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300/90">
            Sistem Informasi Administrasi
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-[1.16] tracking-tight lg:text-4xl xl:text-[44px]">
            Satu pintu untuk administrasi{' '}
            <span className="text-emerald-300">Puskesmas Dasuk.</span>
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-blue-100/75">
            Kelola arsip surat penting, keuangan, inventaris, pengadaan, laporan kegiatan, dan
            dokumen umum dalam satu alur kerja yang terpadu, transparan, dan mudah ditelusuri.
          </p>

          <div className="mt-8 grid max-w-lg gap-2.5 sm:grid-cols-3">
            {[
              { icon: Database, title: 'Terintegrasi', text: 'Satu pusat data' },
              { icon: ShieldCheck, title: 'Terkendali', text: 'Hak akses peran' },
              { icon: CheckCircle2, title: 'Transparan', text: 'Jejak aktivitas' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-sm"
                >
                  <Icon size={18} className="text-emerald-300" />
                  <p className="mt-2.5 text-xs font-bold">{item.title}</p>
                  <p className="mt-0.5 text-[10px] text-blue-100/55">{item.text}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-8 max-w-lg rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-100/60">
                Alur Persetujuan Surat
              </p>
              <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-bold text-emerald-200">
                Terkendali
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {['Kepala Klaster', 'Manajemen/TU', 'Kepala Puskesmas'].map((step, index) => (
                <div key={step} className="flex flex-1 items-center gap-1.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/[0.06] px-2.5 py-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-400/20 text-[10px] font-bold text-emerald-200">
                      {index + 1}
                    </span>
                    <span className="truncate text-[10px] font-medium text-blue-50">{step}</span>
                  </div>
                  {index < 2 ? <ArrowRight size={12} className="shrink-0 text-blue-200/40" /> : null}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[10px] text-blue-100/45">
          <span>UPT Puskesmas Dasuk • Kabupaten Sumenep, Jawa Timur</span>
          <span>{formatLongDate(new Date())}</span>
        </div>
      </aside>

      <main className="relative flex min-h-screen min-h-[100dvh] flex-col bg-slate-50">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#dbeafe_1px,transparent_1px)] [background-size:26px_26px] opacity-50" />

        {/* Compact Identity Header for Mobile & Tablet */}
        <header className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-[#09345a] to-[#0b4f8a] px-4 py-4 text-white sm:px-6 sm:py-5 lg:hidden">
          <div className="absolute inset-0 bg-grid-pattern opacity-60" />
          <div className="relative mx-auto flex max-w-[480px] items-center justify-between gap-3">
            <BrandLogo light compact />
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-200">
              <Sparkles size={11} />
              Terintegrasi
            </span>
          </div>
          <p className="relative mx-auto mt-2.5 max-w-[480px] text-xs leading-relaxed text-blue-100/80">
            Satu pintu untuk arsip surat, keuangan, inventaris, pengadaan, dan dokumen umum UPT
            Puskesmas Dasuk.
          </p>
        </header>

        <div className="relative flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <div className="w-full min-w-0 max-w-[480px]">
            <div className="mb-6 sm:mb-7">
              <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                <HeartPulse size={12} />
                Portal Satu Pintu
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                Masuk ke Portal
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">
                Sistem Informasi Administrasi UPT Puskesmas Dasuk. Masuk menggunakan email dan
                password akun yang terdaftar.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="label-base">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={handleManualChange(setEmail)}
                    className="input-base min-h-[44px] pl-10"
                    placeholder="Masukkan email"
                    autoComplete="email"
                    disabled={submitting}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="label-base">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={handleManualChange(setPassword)}
                    className="input-base min-h-[44px] pl-10 pr-11"
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-5 text-rose-700">
                  {error}
                </div>
              ) : null}

              <Button type="submit" size="lg" className="min-h-[46px] w-full" loading={submitting}>
                Masuk ke Dashboard
                <ArrowRight size={16} />
              </Button>
            </form>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white/70 px-3.5 py-3 text-xs leading-5 text-slate-500">
              <Database size={14} className="mt-0.5 shrink-0 text-slate-400" />
              <p>
                Autentikasi diproses melalui server Laravel. Token sesi disimpan di
                <span className="font-semibold text-slate-700"> localStorage browser</span> dan
                divalidasi ulang setiap halaman dibuka.
              </p>
            </div>

            <p className="mt-5 text-center text-xs text-slate-400">
              © 2026 UPT Puskesmas Dasuk • Portal Satu Pintu
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
