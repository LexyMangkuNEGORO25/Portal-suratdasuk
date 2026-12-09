import { useRef, useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Archive,
  Bell,
  CalendarDays,
  ChevronDown,
  FileStack,
  FolderOpen,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  RefreshCcw,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react'
import Avatar from '../ui/Avatar'
import { Badge } from '../ui/Badge'
import ConfirmDialog from '../ui/ConfirmDialog'
import useAuth from '../../hooks/useAuth'
import useData from '../../hooks/useData'
import useToast from '../../hooks/useToast'
import useClickOutside from '../../hooks/useClickOutside'
import { getRouteTitle } from '../../routes/navigation'
import { getRoleLabel } from '../../data/roles'
import { getCluster } from '../../data/clusters'
import { formatLongDate } from '../../utils/format'
import { getDashboardTasks } from '../../utils/dashboard'

const TASK_ICONS = {
  surat: Archive,
  laporan: FileStack,
  keuangan: ReceiptText,
  pengadaan: ShoppingCart,
  pengguna: Users,
  aktivitas: Bell,
  dokumen: FolderOpen,
  inventaris: Package,
}

export default function Topbar({ onOpenMenu }) {
  const { user, logout } = useAuth()
  const data = useData()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [openPanel, setOpenPanel] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const tasks = getDashboardTasks(user, data)
  const cluster = getCluster(user.clusterId)
  const title = getRouteTitle(location.pathname)

  useClickOutside(notifRef, () => setOpenPanel(null), openPanel === 'notif')
  useClickOutside(profileRef, () => setOpenPanel(null), openPanel === 'profile')

  useEffect(() => {
    setOpenPanel(null)
  }, [location.pathname])

  function goToTask(task) {
    setOpenPanel(null)
    navigate(task.path)
  }

  function handleReset() {
    data.resetData()
    setConfirmReset(false)
    setOpenPanel(null)
    toast.success('Data demo berhasil dipulihkan ke kondisi awal.')
  }

  async function handleLogout() {
    data.logActivity('Logout dari sistem', 'Autentikasi', `${user.name} keluar dari Portal Satu Pintu.`)
    setOpenPanel(null)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:bg-slate-50 lg:hidden"
          aria-label="Buka menu navigasi"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">Portal Satu Pintu</span>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <h1 className="truncate text-[15px] font-bold text-slate-800">{title}</h1>
          </div>
          <p className="mt-0.5 hidden truncate text-[11px] text-slate-400 sm:block">
            Sistem Informasi Administrasi UPT Puskesmas Dasuk
          </p>
        </div>

        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-500 shadow-sm md:flex">
          <CalendarDays size={14} className="text-brand-600" />
          <span>{formatLongDate(new Date())}</span>
        </div>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setOpenPanel((current) => (current === 'notif' ? null : 'notif'))}
            className={`relative rounded-xl border p-2.5 shadow-sm transition ${
              openPanel === 'notif'
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            }`}
            aria-label="Notifikasi tindak lanjut"
            aria-expanded={openPanel === 'notif'}
          >
            <Bell size={18} />
            {tasks.length > 0 ? (
              <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-white bg-rose-500 px-1 text-[9px] font-bold text-white">
                {tasks.length}
              </span>
            ) : null}
          </button>

          {openPanel === 'notif' ? (
            <div className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float animate-slide-up">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">Tindak Lanjut</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {tasks.length ? `${tasks.length} hal perlu perhatian` : 'Semua sudah tertangani'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenPanel(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Tutup notifikasi"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="max-h-[320px] overflow-y-auto">
                {tasks.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-slate-500">
                    Tidak ada tindak lanjut untuk peran Anda saat ini.
                  </p>
                ) : (
                  tasks.map((task) => {
                    const Icon = TASK_ICONS[task.kind] || Bell
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => goToTask(task)}
                        className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-slate-50"
                      >
                        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                          <Icon size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-semibold text-slate-800">{task.title}</span>
                          <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">{task.meta}</span>
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-center text-[10px] text-slate-400">
                Notifikasi bersifat simulasi berdasarkan data demo.
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setOpenPanel((current) => (current === 'profile' ? null : 'profile'))}
            className={`flex items-center gap-2.5 rounded-xl border p-1.5 pr-2 shadow-sm transition sm:pr-3 ${
              openPanel === 'profile'
                ? 'border-brand-200 bg-brand-50'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
            aria-label="Menu profil"
            aria-expanded={openPanel === 'profile'}
          >
            <Avatar name={user.name} size="sm" online />
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-[145px] truncate text-xs font-bold text-slate-800">
                {user.name}
              </span>
              <span className="block text-[10px] text-slate-500">{getRoleLabel(user.role)}</span>
            </span>
            <ChevronDown
              size={14}
              className={`hidden text-slate-400 transition-transform sm:block ${
                openPanel === 'profile' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openPanel === 'profile' ? (
            <div className="absolute right-0 top-full z-50 mt-2 w-[290px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-float animate-slide-up">
              <div className="border-b border-slate-100 px-4 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} size="lg" online />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user.jabatan || getRoleLabel(user.role)}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="blue" dot>{getRoleLabel(user.role)}</Badge>
                  {cluster ? <Badge tone="slate">{cluster.label}</Badge> : null}
                </div>
                <p className="mt-2.5 truncate text-[11px] text-slate-400">{user.email}</p>
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-600 transition hover:bg-amber-50 hover:text-amber-700"
                >
                  <RefreshCcw size={15} />
                  Reset Data Demo
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut size={15} />
                  Keluar dari Sistem
                </button>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-center text-[10px] text-slate-400">
                Frontend Prototype • Data lokal
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        title="Reset data demo?"
        description="Seluruh perubahan yang Anda buat pada prototype akan dihapus dan data contoh akan dimuat ulang. Tindakan ini hanya memengaruhi penyimpanan lokal browser."
        confirmLabel="Ya, reset data"
        tone="warning"
      />
    </header>
  )
}
