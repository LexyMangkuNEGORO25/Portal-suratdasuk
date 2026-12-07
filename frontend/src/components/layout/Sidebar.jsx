import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Sparkles, X, ShieldCheck, Database } from 'lucide-react'
import BrandLogo from '../ui/BrandLogo'
import Avatar from '../ui/Avatar'
import { getNavigationForRole } from '../../routes/navigation'
import { getRoleLabel } from '../../data/roles'
import { getCluster } from '../../data/clusters'
import useAuth from '../../hooks/useAuth'
import useData from '../../hooks/useData'

function getMenuBadge(id, user, data) {
  if (!user) return 0
  if (id === 'surat') {
    if (user.role === 'kepala_klaster' && user.clusterId === 'K1') {
      return data.surat.filter((item) => item.status === 'menunggu_tu').length
    }
    if (user.role === 'kepala_puskesmas') {
      return data.surat.filter((item) => item.status === 'menunggu_kepala').length
    }
    if (user.role === 'kepala_klaster') {
      return data.surat.filter(
        (item) => item.clusterId === user.clusterId && ['draft', 'revisi'].includes(item.status),
      ).length
    }
    return 0
  }
  if (id === 'keuangan' && user.role === 'bendahara') {
    return data.pengajuanAnggaran.filter((item) => item.status === 'menunggu').length
  }
  if (id === 'pengadaan') {
    if (user.role === 'bendahara') {
      return data.pengadaan.filter((item) => item.status === 'diajukan').length
    }
    if (user.role === 'kepala_puskesmas') {
      return data.pengadaan.filter((item) => item.status === 'diverifikasi').length
    }
  }
  if (id === 'laporan' && user.role === 'kepala_klaster' && user.clusterId === 'K1') {
    return data.laporan.filter((item) => item.status === 'menunggu_verifikasi').length
  }
  return 0
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const data = useData()
  const navigate = useNavigate()
  const sections = getNavigationForRole(user.role)
  const cluster = getCluster(user.clusterId)

  function handleLogout() {
    data.logActivity('Logout dari sistem', 'Autentikasi', `${user.name} keluar dari Portal Satu Pintu.`)
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm transition-opacity lg:hidden ${
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[276px] transform flex-col overflow-hidden bg-gradient-to-b from-navy-900 via-[#093861] to-navy-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-70" />
        <div className="pointer-events-none absolute -right-16 top-28 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-24 h-56 w-56 rounded-full bg-brand-400/10 blur-3xl" />

        <div className="relative flex h-[78px] shrink-0 items-center justify-between border-b border-white/10 px-5">
          <BrandLogo light />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-blue-100/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative px-5 pt-4">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
            <ShieldCheck size={15} className="shrink-0 text-emerald-300" />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-blue-50">
                {getRoleLabel(user.role)}
              </p>
              <p className="truncate text-[10px] text-blue-100/60">
                {cluster ? cluster.label : 'Lingkup Puskesmas'}
              </p>
            </div>
          </div>
        </div>

        <nav className="scrollbar-thin relative flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.label} className="mb-5 last:mb-0">
              <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200/40">
                {section.label}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const badge = getMenuBadge(item.id, user, data)
                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      end={item.path === '/dashboard'}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                          isActive
                            ? 'bg-white/[0.13] text-white shadow-sm ring-1 ring-white/10'
                            : 'text-blue-100/70 hover:bg-white/[0.06] hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-emerald-400 transition-opacity ${
                              isActive ? 'opacity-100' : 'opacity-0'
                            }`}
                          />
                          <Icon
                            size={17}
                            strokeWidth={isActive ? 2.2 : 1.9}
                            className={isActive ? 'text-emerald-300' : 'text-blue-200/60 group-hover:text-blue-100'}
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {badge > 0 ? (
                            <span
                              className={`grid min-w-[20px] place-items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                isActive ? 'bg-emerald-400 text-navy-950' : 'bg-amber-400/90 text-navy-950'
                              }`}
                            >
                              {badge}
                            </span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative shrink-0 border-t border-white/10 p-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-300/90">
              <Sparkles size={13} />
              Mode Demonstrasi
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-blue-100/55">
              Seluruh data merupakan simulasi dan tersimpan di penyimpanan lokal browser.
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2.5 rounded-xl px-1.5 py-1.5">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.name}</p>
              <p className="truncate text-[10px] text-blue-100/50">{user.jabatan || getRoleLabel(user.role)}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-blue-200/50 transition hover:bg-white/10 hover:text-rose-300"
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut size={16} />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-center gap-1.5 text-[9px] text-blue-200/30">
            <Database size={10} />
            localStorage • Frontend Prototype v1.0
          </div>
        </div>
      </aside>
    </>
  )
}
