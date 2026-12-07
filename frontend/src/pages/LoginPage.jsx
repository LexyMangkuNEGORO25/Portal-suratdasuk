import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import BrandLogo from '../components/ui/BrandLogo'
import Button from '../components/ui/Button'
import { DEMO_CLUSTER_ACCOUNTS, DEMO_ROLES } from '../data/demoAccounts'
import { CLUSTERS } from '../data/clusters'
import { getRoleLabel } from '../data/roles'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { formatLongDate } from '../utils/format'

const ROLE_ICONS = {
  admin: ShieldCheck,
  pegawai: Users,
  kepala_klaster: Building2,
  bendahara: Wallet,
  kepala_puskesmas: ClipboardCheck,
}

const ROLE_ICON_STYLES = {
  admin: 'bg-slate-100 text-slate-600',
  pegawai: 'bg-sky-50 text-sky-600',
  kepala_klaster: 'bg-blue-50 text-blue-600',
  bendahara: 'bg-emerald-50 text-emerald-600',
  kepala_puskesmas: 'bg-indigo-50 text-indigo-600',
}

export default function LoginPage() {
  const { user, login } = useAuth()
  const data = useData()
  const toast = useToast()
  const navigate = useNavigate()

  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [showPassword, setShowPassword] = useState(false)
  const [activeRole, setActiveRole] = useState('admin')
  const [selectedCluster, setSelectedCluster] = useState('K1')
  const [error, setError] = useState('')

  if (user) return <Navigate to="/dashboard" replace />

  function pickDemo(role) {
    const demo = DEMO_ROLES.find((item) => item.role === role)
    if (!demo) return
    setActiveRole(role)
    if (role === 'kepala_klaster') {
      const clusterAccount =
        DEMO_CLUSTER_ACCOUNTS.find((item) => item.clusterId === selectedCluster) ||
        DEMO_CLUSTER_ACCOUNTS[0]
      setUsername(clusterAccount.username)
      setPassword(clusterAccount.password)
    } else {
      setUsername(demo.username)
      setPassword(demo.password)
    }
    setError('')
  }

  function pickCluster(clusterId) {
    setSelectedCluster(clusterId)
    setActiveRole('kepala_klaster')
    const account = DEMO_CLUSTER_ACCOUNTS.find((item) => item.clusterId === clusterId)
    if (account) {
      setUsername(account.username)
      setPassword(account.password)
    }
    setError('')
  }

  function handleManualChange(setter) {
    return (event) => {
      setter(event.target.value)
      setError('')
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const account = data.users.find(
      (item) => item.username.toLowerCase() === username.trim().toLowerCase(),
    )
    if (!account || account.password !== password) {
      setError('Username atau password tidak sesuai. Gunakan salah satu akun demo di samping.')
      return
    }
    if (account.status !== 'aktif') {
      setError('Akun ini sedang nonaktif. Silakan gunakan akun demo lain.')
      return
    }
    login(account)
    data.logActivity(
      'Login ke sistem',
      'Autentikasi',
      `${account.name} masuk sebagai ${getRoleLabel(account.role)}.`,
      account,
    )
    toast.success(`Selamat datang, ${account.name.split(',')[0]}.`)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.08fr_0.92fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-navy-950 via-[#09345a] to-[#0b4f8a] p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div className="absolute inset-0 bg-grid-pattern opacity-80" />
        <div className="absolute -right-24 top-24 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-brand-400/10 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <BrandLogo light />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200">
            <Sparkles size={12} />
            Prototipe Frontend
          </span>
        </div>

        <div className="relative my-auto max-w-xl py-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300/90">
            Sistem Informasi Administrasi
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.16] tracking-tight xl:text-[44px]">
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

      <main className="relative flex min-h-screen flex-col bg-slate-50">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#dbeafe_1px,transparent_1px)] [background-size:26px_26px] opacity-50" />
        <div className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
          <div className="w-full max-w-[480px]">
            <div className="mb-7 flex lg:hidden">
              <BrandLogo />
            </div>

            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700">
                <HeartPulse size={12} />
                Portal Satu Pintu
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                Masuk ke Portal
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">
                Sistem Informasi Administrasi UPT Puskesmas Dasuk. Pilih akun demo sesuai peran
                untuk memulai demonstrasi.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                Akun Demo
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {DEMO_ROLES.map((demo) => {
                  const Icon = ROLE_ICONS[demo.role]
                  const active = activeRole === demo.role
                  return (
                    <button
                      key={demo.role}
                      type="button"
                      onClick={() => pickDemo(demo.role)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-brand-300 bg-brand-50/70 ring-2 ring-brand-500/10'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      } ${demo.role === 'kepala_puskesmas' ? 'col-span-2 sm:col-span-1' : ''}`}
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${ROLE_ICON_STYLES[demo.role]}`}
                      >
                        <Icon size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-slate-800">
                          {demo.label}
                        </span>
                        <span className="mt-0.5 block truncate text-[9px] text-slate-400">
                          {demo.role === 'kepala_klaster'
                            ? `${selectedCluster} • ${selectedCluster === 'K1' ? 'Manajemen/TU' : 'Klaster'}`
                            : demo.description}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>

              {activeRole === 'kepala_klaster' ? (
                <div className="mt-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-2.5">
                  <p className="mb-2 text-[10px] font-semibold text-blue-800">
                    Pilih klaster untuk akun Kepala Klaster:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CLUSTERS.map((cluster) => (
                      <button
                        key={cluster.id}
                        type="button"
                        onClick={() => pickCluster(cluster.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition ${
                          selectedCluster === cluster.id
                            ? 'bg-brand-700 text-white shadow-sm'
                            : 'border border-blue-200 bg-white text-blue-700 hover:bg-blue-100'
                        }`}
                        title={cluster.label}
                      >
                        {cluster.id}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[9px] text-blue-700/60">
                    {CLUSTERS.find((item) => item.id === selectedCluster)?.label}
                  </p>
                </div>
              ) : null}

              <div className="mt-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span className="text-[10px] text-slate-400">Kredensial terisi otomatis</span>
                <span className="font-mono text-[10px] font-semibold text-slate-600">
                  {username} / {password}
                </span>
              </div>
            </div>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                atau masuk manual
              </span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="login-username" className="label-base">
                  Username
                </label>
                <div className="relative">
                  <UserRound
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="login-username"
                    value={username}
                    onChange={handleManualChange(setUsername)}
                    className="input-base pl-10"
                    placeholder="Masukkan username"
                    autoComplete="username"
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
                    className="input-base pl-10 pr-11"
                    placeholder="Masukkan password"
                    autoComplete="current-password"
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

              <Button type="submit" size="lg" className="w-full">
                Masuk ke Dashboard
                <ArrowRight size={16} />
              </Button>
            </form>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-200 bg-white/70 px-3.5 py-3 text-[10px] leading-5 text-slate-500">
              <Database size={13} className="mt-0.5 shrink-0 text-slate-400" />
              <p>
                Prototipe frontend tanpa backend. Akun demo dan seluruh data disimpan di
                <span className="font-semibold text-slate-700"> localStorage browser</span>, bukan
                pada database Puskesmas.
              </p>
            </div>

            <p className="mt-5 text-center text-[10px] text-slate-400">
              © 2026 UPT Puskesmas Dasuk • Portal Satu Pintu
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
