import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  LockKeyhole,
  Minus,
  Pencil,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Wallet,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import SectionCard from '../components/ui/SectionCard'
import Tabs from '../components/ui/Tabs'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import StatusBadge, { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Avatar from '../components/ui/Avatar'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import UserFormModal from '../components/pengguna/UserFormModal'
import useAuth from '../hooks/useAuth'
import useToast from '../hooks/useToast'
import { CLUSTERS } from '../data/clusters'
import { ROLE_OPTIONS } from '../data/roles'
import { ALL_NAV_ITEMS } from '../routes/navigation'
import {
  createUser,
  fetchClusterOptions,
  fetchRoleOptions,
  fetchUserById,
  fetchUserStats,
  fetchUsers,
  updateUser,
  updateUserStatus,
} from '../lib/usersApi'
import { formatDate, formatDateTime } from '../utils/format'

const ROLE_ICONS = {
  admin: ShieldCheck,
  pegawai: Users,
  kepala_klaster: Building2,
  bendahara: Wallet,
  kepala_puskesmas: ClipboardCheck,
}

const ROLE_STYLES = {
  admin: 'bg-slate-100 text-slate-600',
  pegawai: 'bg-sky-50 text-sky-600',
  kepala_klaster: 'bg-blue-50 text-blue-600',
  bendahara: 'bg-emerald-50 text-emerald-600',
  kepala_puskesmas: 'bg-indigo-50 text-indigo-600',
}

const ROLE_TONES = {
  admin: 'slate',
  pegawai: 'sky',
  kepala_klaster: 'blue',
  bendahara: 'green',
  kepala_puskesmas: 'indigo',
}

const PER_PAGE = 10

export default function ManajemenPenggunaPage() {
  const { user, logout } = useAuth()
  const toast = useToast()

  const [tab, setTab] = useState('pengguna')
  const [users, setUsers] = useState([])
  const [meta, setMeta] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: PER_PAGE,
    total: 0,
  })
  const [stats, setStats] = useState(null)
  const [roleOptions, setRoleOptions] = useState([])
  const [clusterOptions, setClusterOptions] = useState([])
  const [mastersLoading, setMastersLoading] = useState(true)
  const [mastersError, setMastersError] = useState('')
  const [mastersReloadKey, setMastersReloadKey] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [editLoadingId, setEditLoadingId] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [statusSaving, setStatusSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setMastersLoading(true)
    setMastersError('')

    Promise.all([
      fetchRoleOptions({ signal: controller.signal }),
      fetchClusterOptions({ signal: controller.signal }),
    ])
      .then(([roles, clusters]) => {
        if (!active) return
        setRoleOptions(roles)
        setClusterOptions(clusters)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return
        setRoleOptions([])
        setClusterOptions([])
        setMastersError(requestError?.message || 'Gagal memuat pilihan role dan klaster.')
      })
      .finally(() => {
        if (active) setMastersLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [mastersReloadKey])

  useEffect(() => {
    const controller = new AbortController()

    fetchUserStats({ signal: controller.signal })
      .then((result) => setStats(result))
      .catch((requestError) => {
        if (requestError?.name !== 'AbortError') setStats(null)
      })

    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const isActive =
      statusFilter === 'aktif' ? '1' : statusFilter === 'nonaktif' ? '0' : ''

    setLoading(true)
    setError('')

    fetchUsers({
      page,
      perPage: PER_PAGE,
      search,
      roleId: roleFilter,
      isActive,
      signal: controller.signal,
    })
      .then((result) => {
        if (!active) return

        if (result.meta.currentPage > result.meta.lastPage) {
          setPage(result.meta.lastPage)
          return
        }

        setUsers(result.users)
        setMeta(result.meta)
      })
      .catch((requestError) => {
        if (!active || requestError?.name === 'AbortError') return

        setUsers([])
        setMeta({ currentPage: page, lastPage: 1, perPage: PER_PAGE, total: 0 })
        setError(requestError?.message || 'Gagal memuat data pengguna.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [page, search, roleFilter, statusFilter, reloadKey])

  const pageNumbers = useMemo(() => {
    const lastPage = Math.max(meta.lastPage, 1)
    const visible = Math.min(lastPage, 5)
    const start = Math.max(1, Math.min(meta.currentPage - 2, lastPage - visible + 1))

    return Array.from({ length: visible }, (_, index) => start + index)
  }, [meta.currentPage, meta.lastPage])

  const hasFilter = Boolean(search || roleFilter || statusFilter)
  const startItem = meta.total === 0 ? 0 : (meta.currentPage - 1) * meta.perPage + 1
  const endItem = Math.min(meta.currentPage * meta.perPage, meta.total)

  function handleRoleChange(value) {
    setRoleFilter(value)
    setPage(1)
  }

  function handleStatusChange(value) {
    setStatusFilter(value)
    setPage(1)
  }

  function reload() {
    setReloadKey((key) => key + 1)
    setMastersReloadKey((key) => key + 1)
  }

  async function handleCreate(payload) {
    try {
      await createUser(payload)

      setFormOpen(false)
      setPage(1)
      setReloadKey((key) => key + 1)
      toast.success(`Pengguna ${payload.name} berhasil ditambahkan.`)

      return { ok: true }
    } catch (requestError) {
      if (requestError?.status === 401) {
        toast.error('Sesi Anda berakhir. Silakan masuk kembali.')
        await logout()
        return {
          ok: false,
          message: 'Sesi Anda berakhir. Silakan masuk kembali.',
        }
      }

      return {
        ok: false,
        message: requestError?.message || 'Gagal menambahkan pengguna.',
        errors: requestError?.errors || null,
      }
    }
  }

  async function handleEdit(row) {
    if (editLoadingId !== null) return

    setEditLoadingId(row.id)

    try {
      const detail = await fetchUserById(row.id)
      setEditUser(detail)
      setEditOpen(true)
    } catch (requestError) {
      if (requestError?.status === 401) {
        toast.error('Sesi Anda berakhir. Silakan masuk kembali.')
        await logout()
        return
      }

      toast.error(requestError?.message || 'Gagal memuat detail pengguna.')
    } finally {
      setEditLoadingId(null)
    }
  }

  function closeEdit() {
    setEditOpen(false)
    setEditUser(null)
  }

  async function handleUpdate(payload) {
    if (!editUser) {
      return { ok: false, message: 'Data pengguna tidak tersedia.' }
    }

    try {
      await updateUser(editUser.id, payload)

      closeEdit()
      setReloadKey((key) => key + 1)
      toast.success(`Data ${payload.name} berhasil diperbarui.`)

      return { ok: true }
    } catch (requestError) {
      if (requestError?.status === 401) {
        toast.error('Sesi Anda berakhir. Silakan masuk kembali.')
        await logout()
        return {
          ok: false,
          message: 'Sesi Anda berakhir. Silakan masuk kembali.',
        }
      }

      return {
        ok: false,
        message: requestError?.message || 'Gagal memperbarui pengguna.',
        errors: requestError?.errors || null,
      }
    }
  }

  function openStatusConfirm(row) {
    if (statusSaving) return

    if (row.id === user.id && row.status === 'aktif') {
      toast.error('Anda tidak dapat menonaktifkan akun sendiri.')
      return
    }

    setStatusTarget({
      id: row.id,
      name: row.name,
      isActive: row.status === 'aktif',
    })
  }

  function closeStatusConfirm() {
    if (statusSaving) return
    setStatusTarget(null)
  }

  async function handleStatusConfirm() {
    if (!statusTarget || statusSaving) return

    const nextActive = !statusTarget.isActive
    const { id, name } = statusTarget

    setStatusSaving(true)

    try {
      await updateUserStatus(id, nextActive)

      setStatusTarget(null)
      setReloadKey((key) => key + 1)
      toast.success(
        nextActive
          ? `Akun ${name} berhasil diaktifkan.`
          : `Akun ${name} berhasil dinonaktifkan.`,
      )
    } catch (requestError) {
      if (requestError?.status === 401) {
        toast.error('Sesi Anda berakhir. Silakan masuk kembali.')
        await logout()
        return
      }

      toast.error(requestError?.message || 'Gagal mengubah status pengguna.')
    } finally {
      setStatusSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administrasi Sistem"
        title="Manajemen Pengguna"
        description="Kelola akun, role, status aktif, dan hak akses modul. Daftar pengguna diambil langsung dari database melalui API."
        badge={<Badge tone="slate">Khusus Admin</Badge>}
        actions={
          <>
            <Button variant="secondary" onClick={reload} disabled={loading}>
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              Muat Ulang
            </Button>
            <Button onClick={() => setFormOpen(true)} title="Tambah pengguna baru">
              <UserPlus size={15} />
              Tambah Pengguna
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pengguna"
          value={stats ? stats.total : '—'}
          subtitle="Seluruh akun pengguna"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Akun Aktif"
          value={stats ? stats.active : '—'}
          subtitle="Dapat masuk ke portal"
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          label="Akun Nonaktif"
          value={stats ? stats.inactive : '—'}
          subtitle="Akses masuk ditangguhkan"
          icon={UserX}
          tone="rose"
        />
        <StatCard
          label="Role Terdaftar"
          value={ROLE_OPTIONS.length}
          subtitle="Lima peran pengguna"
          icon={ShieldCheck}
          tone="indigo"
        />
      </div>

      <Tabs
        items={[
          { id: 'pengguna', label: 'Daftar Pengguna', count: stats ? stats.total : meta.total },
          { id: 'role', label: 'Role & Permission', count: ROLE_OPTIONS.length },
        ]}
        value={tab}
        onChange={setTab}
        className="sm:max-w-lg"
      />

      {tab === 'pengguna' ? (
        <SectionCard
          title="Daftar Akun"
          description="Data akun dari database Laravel melalui GET /api/users."
          icon={Users}
          noPadding
        >
          <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
            <SearchInput
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Cari nama atau email..."
              className="flex-1"
            />
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <FilterSelect
                value={roleFilter}
                onChange={handleRoleChange}
                options={roleOptions.map((role) => ({
                  value: String(role.id),
                  label: role.label,
                }))}
                placeholder="Semua Role"
                label="Filter role"
                disabled={roleOptions.length === 0}
              />
              <FilterSelect
                value={statusFilter}
                onChange={handleStatusChange}
                options={[
                  { value: 'aktif', label: 'Aktif' },
                  { value: 'nonaktif', label: 'Nonaktif' },
                ]}
                placeholder="Semua Status"
                label="Filter status akun"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <Loader2 size={24} className="animate-spin text-brand-600" />
              <p className="mt-2 text-sm font-semibold text-slate-700">Memuat data pengguna...</p>
              <p className="text-xs text-slate-500">Mengambil data dari server Laravel.</p>
            </div>
          ) : error ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle size={22} />
              </span>
              <p className="mt-2 text-sm font-semibold text-slate-800">Gagal memuat data pengguna</p>
              <p className="max-w-md text-xs leading-5 text-slate-500">{error}</p>
              <Button variant="secondary" size="sm" onClick={reload} className="mt-3">
                <RefreshCw size={14} />
                Coba Lagi
              </Button>
            </div>
          ) : (
            <DataTable
              rows={users}
              minWidth="980px"
              emptyTitle={hasFilter ? 'Pengguna tidak ditemukan' : 'Belum ada pengguna'}
              emptyDescription={
                hasFilter
                  ? 'Ubah kata kunci atau filter untuk menemukan pengguna lain.'
                  : 'Akun pengguna yang terdaftar pada database akan tampil di sini.'
              }
              columns={[
                {
                  key: 'name',
                  label: 'Nama',
                  className: 'min-w-[230px]',
                  render: (row) => (
                    <div className="flex items-center gap-2.5">
                      <Avatar name={row.name} size="sm" online={row.status === 'aktif'} />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold text-slate-800">
                          {row.name}
                          {row.id === user.id ? (
                            <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[8px] font-bold text-brand-700">
                              ANDA
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-400">
                          {row.email || '-'}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'role',
                  label: 'Role',
                  render: (row) => (
                    <Badge tone={ROLE_TONES[row.role] || 'slate'}>
                      {row.roleLabel || row.role || '-'}
                    </Badge>
                  ),
                },
                {
                  key: 'cluster',
                  label: 'Klaster',
                  render: (row) =>
                    row.cluster?.name ? (
                      <span className="whitespace-nowrap text-xs text-slate-600">
                        {row.cluster.name}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Lingkup puskesmas</span>
                    ),
                },
                {
                  key: 'status',
                  label: 'Status',
                  render: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: 'createdAt',
                  label: 'Terdaftar',
                  render: (row) => (
                    <span
                      className="whitespace-nowrap text-[11px] text-slate-500"
                      title={row.createdAt ? formatDateTime(row.createdAt) : 'Tanggal tidak tersedia'}
                    >
                      {row.createdAt ? formatDate(row.createdAt) : '-'}
                    </span>
                  ),
                },
                {
                  key: 'action',
                  label: 'Aksi',
                  className: 'w-[100px]',
                  render: (row) => (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(row)}
                        disabled={editLoadingId !== null}
                        className={
                          editLoadingId !== null
                            ? 'cursor-not-allowed rounded-lg p-2 text-slate-300'
                            : 'rounded-lg p-2 text-slate-500 transition hover:bg-brand-50 hover:text-brand-700'
                        }
                        title={
                          editLoadingId === row.id ? 'Memuat data pengguna...' : 'Edit pengguna'
                        }
                        aria-label={`Edit ${row.name}`}
                      >
                        {editLoadingId === row.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Pencil size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openStatusConfirm(row)}
                        disabled={statusSaving || (row.id === user.id && row.status === 'aktif')}
                        className={
                          row.id === user.id && row.status === 'aktif'
                            ? 'cursor-not-allowed rounded-lg p-2 text-slate-300'
                            : statusSaving
                              ? 'cursor-not-allowed rounded-lg p-2 text-slate-300'
                              : row.status === 'aktif'
                                ? 'rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600'
                                : 'rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600'
                        }
                        title={
                          statusSaving && statusTarget?.id === row.id
                            ? 'Memproses perubahan status...'
                            : row.id === user.id && row.status === 'aktif'
                              ? 'Akun sendiri tidak dapat dinonaktifkan'
                              : row.status === 'aktif'
                                ? `Nonaktifkan ${row.name}`
                                : `Aktifkan ${row.name}`
                        }
                        aria-label={
                          row.id === user.id && row.status === 'aktif'
                            ? `Akun sendiri tidak dapat dinonaktifkan`
                            : row.status === 'aktif'
                              ? `Nonaktifkan ${row.name}`
                              : `Aktifkan ${row.name}`
                        }
                      >
                        {statusSaving && statusTarget?.id === row.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : row.status === 'aktif' ? (
                          <UserX size={15} />
                        ) : (
                          <UserCheck size={15} />
                        )}
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Menampilkan {startItem}–{endItem} dari {meta.total} pengguna
            </span>

            <div className="flex items-center justify-center gap-1">
              <Button
                variant="secondary"
                size="iconSm"
                onClick={() => setPage(Math.max(meta.currentPage - 1, 1))}
                disabled={loading || meta.currentPage <= 1}
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft size={14} />
              </Button>

              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  disabled={loading}
                  aria-current={pageNumber === meta.currentPage ? 'page' : undefined}
                  className={`h-8 min-w-8 rounded-lg px-2 text-[11px] font-semibold transition ${
                    pageNumber === meta.currentPage
                      ? 'bg-brand-700 text-white'
                      : 'text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed'
                  }`}
                >
                  {pageNumber}
                </button>
              ))}

              <Button
                variant="secondary"
                size="iconSm"
                onClick={() => setPage(Math.min(meta.currentPage + 1, meta.lastPage))}
                disabled={loading || meta.currentPage >= meta.lastPage}
                aria-label="Halaman berikutnya"
              >
                <ChevronRight size={14} />
              </Button>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5">
              <LockKeyhole size={11} /> Khusus Admin • Data dari database
            </span>
          </div>
        </SectionCard>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3.5">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <div>
              <p className="text-xs font-bold text-blue-900">Kebijakan akses role</p>
              <p className="mt-0.5 text-[11px] leading-5 text-blue-800/70">
                Matriks di bawah menjelaskan hak akses setiap role pada aplikasi. Aturan navigasi
                dan tombol tindakan mengikuti role yang sedang masuk.
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {ROLE_OPTIONS.map((role) => {
              const Icon = ROLE_ICONS[role.key]
              const count = users.filter((item) => item.role === role.key).length
              return (
                <div key={role.key} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${ROLE_STYLES[role.key]}`}>
                      <Icon size={19} />
                    </span>
                    <Badge tone="slate">{count} di halaman ini</Badge>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{role.label}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-slate-500">{role.description}</p>
                  <ul className="mt-3 space-y-1.5">
                    {role.permissions.map((permission) => (
                      <li key={permission} className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-600">
                        <Check size={12} className="mt-0.5 shrink-0 text-emerald-500" />
                        {permission}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          <SectionCard
            title="Matriks Hak Akses Modul"
            description="Ringkasan modul yang dapat dibuka oleh masing-masing role."
            icon={ShieldCheck}
            noPadding
          >
            <div className="table-wrap">
              <table className="table-base" style={{ minWidth: '980px' }}>
                <thead>
                  <tr>
                    <th className="min-w-[230px]">Modul</th>
                    {ROLE_OPTIONS.map((role) => (
                      <th key={role.key} className="text-center">
                        {role.shortLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ALL_NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-slate-500">
                              <Icon size={13} />
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-slate-700">{item.label}</p>
                              <p className="text-[10px] text-slate-400">{item.description}</p>
                            </div>
                          </div>
                        </td>
                        {ROLE_OPTIONS.map((role) => (
                          <td key={role.key} className="text-center">
                            {item.roles.includes(role.key) ? (
                              <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                                <Check size={13} />
                              </span>
                            ) : (
                              <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-slate-50 text-slate-300">
                                <Minus size={12} />
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400">
              Matriks bersifat informatif pada aplikasi. Role & permission belum dapat diubah
              secara bebas untuk menjaga konsistensi alur kerja.
            </div>
          </SectionCard>

          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
            {CLUSTERS.map((cluster) => {
              const total = users.filter((item) => item.clusterId === cluster.id).length
              return (
                <div key={cluster.id} className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cluster.color }} />
                    {cluster.label}
                  </p>
                  <p className="mt-1.5 text-lg font-extrabold text-slate-800">{total}</p>
                  <p className="text-[9px] text-slate-400">di halaman ini</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <UserFormModal
        mode="create"
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleCreate}
        roleOptions={roleOptions}
        clusterOptions={clusterOptions}
        mastersLoading={mastersLoading}
        mastersError={mastersError}
        onReloadMasters={() => setMastersReloadKey((key) => key + 1)}
      />

      <UserFormModal
        mode="edit"
        open={editOpen}
        initial={editUser}
        onClose={closeEdit}
        onSubmit={handleUpdate}
        roleOptions={roleOptions}
        clusterOptions={clusterOptions}
        mastersLoading={mastersLoading}
        mastersError={mastersError}
        onReloadMasters={() => setMastersReloadKey((key) => key + 1)}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={closeStatusConfirm}
        onConfirm={handleStatusConfirm}
        title={statusTarget?.isActive ? 'Nonaktifkan Pengguna' : 'Aktifkan Pengguna'}
        description={
          statusTarget ? (
            <>
              {statusTarget.isActive ? 'Nonaktifkan' : 'Aktifkan'} akun{' '}
              <span className="font-semibold text-slate-800">{statusTarget.name}</span>?
              {statusTarget.isActive
                ? ' Pengguna tidak akan dapat masuk sampai akun diaktifkan kembali.'
                : ' Pengguna akan dapat kembali masuk ke portal.'}
            </>
          ) : null
        }
        confirmLabel={
          statusSaving
            ? 'Memproses...'
            : statusTarget?.isActive
              ? 'Nonaktifkan'
              : 'Aktifkan'
        }
        cancelLabel="Batal"
        tone={statusTarget?.isActive ? 'danger' : 'success'}
      />
    </div>
  )
}
