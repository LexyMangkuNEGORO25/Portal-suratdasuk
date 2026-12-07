import { useMemo, useState } from 'react'
import {
  Building2,
  Check,
  ClipboardCheck,
  LockKeyhole,
  Minus,
  Pencil,
  Power,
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
import UserFormModal from '../components/pengguna/UserFormModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getClusterLabel } from '../data/clusters'
import { getRoleLabel, ROLE_DEFINITIONS, ROLE_OPTIONS } from '../data/roles'
import { ALL_NAV_ITEMS } from '../routes/navigation'
import { formatDateTime, formatRelativeTime } from '../utils/format'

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

export default function ManajemenPenggunaPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [tab, setTab] = useState('pengguna')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return [...data.users]
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.name, item.username, item.email, item.jabatan]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchRole = !roleFilter || item.role === roleFilter
        const matchStatus = !statusFilter || item.status === statusFilter
        return matchSearch && matchRole && matchStatus
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [data.users, search, roleFilter, statusFilter])

  const activeCount = data.users.filter((item) => item.status === 'aktif').length
  const inactiveCount = data.users.length - activeCount

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(item) {
    setEditing(item)
    setFormOpen(true)
  }

  function handleSave(payload) {
    if (editing) {
      const patch = { ...payload }
      if (!patch.password) delete patch.password
      data.updateUser(editing.id, patch, {
        activity: 'Memperbarui pengguna',
        description: `Data akun ${payload.name} (${payload.username}) diperbarui.`,
      })
      toast.success('Data pengguna berhasil diperbarui.')
    } else {
      data.addUser({
        ...payload,
        lastLogin: null,
        createdAt: new Date().toISOString(),
      })
      toast.success('Akun pengguna baru berhasil ditambahkan.')
    }
    setFormOpen(false)
    setEditing(null)
  }

  function toggleStatus(item) {
    if (item.id === user.id) {
      toast.error('Anda tidak dapat menonaktifkan akun yang sedang digunakan.')
      return
    }
    const nextStatus = item.status === 'aktif' ? 'nonaktif' : 'aktif'
    data.updateUser(
      item.id,
      { status: nextStatus },
      {
        activity: nextStatus === 'aktif' ? 'Mengaktifkan akun pengguna' : 'Menonaktifkan akun pengguna',
        description: `Akun ${item.name} (${item.username}) diubah menjadi ${nextStatus}.`,
      },
    )
    toast.success(
      nextStatus === 'aktif'
        ? `Akun ${item.name} diaktifkan kembali.`
        : `Akun ${item.name} dinonaktifkan.`,
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administrasi Sistem"
        title="Manajemen Pengguna"
        description="Kelola akun demo, role, status aktif, dan hak akses modul. Perubahan hanya tersimpan pada penyimpanan lokal browser."
        badge={<Badge tone="slate">Khusus Admin</Badge>}
        actions={
          <Button onClick={openAdd}>
            <UserPlus size={15} />
            Tambah Pengguna
          </Button>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Pengguna" value={data.users.length} subtitle="Seluruh akun demo" icon={Users} tone="blue" />
        <StatCard label="Akun Aktif" value={activeCount} subtitle="Dapat masuk ke portal" icon={UserCheck} tone="emerald" />
        <StatCard label="Akun Nonaktif" value={inactiveCount} subtitle="Akses masuk ditangguhkan" icon={UserX} tone="rose" />
        <StatCard label="Role Terdaftar" value={ROLE_OPTIONS.length} subtitle="Lima peran pengguna" icon={ShieldCheck} tone="indigo" />
      </div>

      <Tabs
        items={[
          { id: 'pengguna', label: 'Daftar Pengguna', count: data.users.length },
          { id: 'role', label: 'Role & Permission', count: ROLE_OPTIONS.length },
        ]}
        value={tab}
        onChange={setTab}
        className="sm:max-w-lg"
      />

      {tab === 'pengguna' ? (
        <SectionCard
          title="Daftar Akun"
          description="Status akun dan kredensial demo dapat diubah melalui data lokal."
          icon={Users}
          noPadding
        >
          <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari nama, username, atau email..."
              className="flex-1"
            />
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <FilterSelect
                value={roleFilter}
                onChange={setRoleFilter}
                options={ROLE_OPTIONS.map((role) => ({ value: role.key, label: role.label }))}
                placeholder="Semua Role"
                label="Filter role"
              />
              <FilterSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'aktif', label: 'Aktif' },
                  { value: 'nonaktif', label: 'Nonaktif' },
                ]}
                placeholder="Semua Status"
                label="Filter status akun"
              />
            </div>
          </div>

          <DataTable
            rows={rows}
            minWidth="1120px"
            emptyTitle="Pengguna tidak ditemukan"
            emptyDescription="Ubah filter atau tambahkan akun pengguna baru."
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
                      <p className="mt-0.5 truncate text-[10px] text-slate-400">{row.email || '-'}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'username',
                label: 'Username',
                render: (row) => (
                  <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-[10px] font-semibold text-slate-600">
                    {row.username}
                  </span>
                ),
              },
              {
                key: 'role',
                label: 'Role',
                render: (row) => <Badge tone={ROLE_TONES[row.role] || 'slate'}>{getRoleLabel(row.role)}</Badge>,
              },
              {
                key: 'cluster',
                label: 'Klaster',
                render: (row) =>
                  row.clusterId ? (
                    <span className="whitespace-nowrap text-xs text-slate-600">
                      {getClusterLabel(row.clusterId)}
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
                key: 'lastLogin',
                label: 'Terakhir Login',
                render: (row) => (
                  <span
                    className="whitespace-nowrap text-[11px] text-slate-500"
                    title={row.lastLogin ? formatDateTime(row.lastLogin) : 'Belum pernah login'}
                  >
                    {row.lastLogin ? formatRelativeTime(row.lastLogin) : 'Belum pernah'}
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
                      onClick={() => openEdit(row)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"
                      title="Edit pengguna"
                      aria-label={`Edit ${row.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(row)}
                      disabled={row.id === user.id}
                      className={`rounded-lg p-2 transition ${
                        row.id === user.id
                          ? 'cursor-not-allowed text-slate-200'
                          : row.status === 'aktif'
                            ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                            : 'text-slate-400 hover:bg-emerald-50 hover:text-emerald-600'
                      }`}
                      title={
                        row.id === user.id
                          ? 'Akun yang sedang digunakan tidak dapat dinonaktifkan'
                          : row.status === 'aktif'
                            ? 'Nonaktifkan akun'
                            : 'Aktifkan akun'
                      }
                      aria-label={
                        row.status === 'aktif' ? `Nonaktifkan ${row.name}` : `Aktifkan ${row.name}`
                      }
                    >
                      <Power size={15} />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
            <span>
              Menampilkan {rows.length} dari {data.users.length} pengguna
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LockKeyhole size={11} /> Perubahan data demo hanya berlaku di browser ini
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
                Matriks di bawah menjelaskan hak akses setiap role pada prototype. Aturan navigasi
                dan tombol tindakan mengikuti role yang sedang masuk.
              </p>
            </div>
          </div>

          <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {ROLE_OPTIONS.map((role) => {
              const Icon = ROLE_ICONS[role.key]
              const count = data.users.filter((item) => item.role === role.key).length
              return (
                <div key={role.key} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${ROLE_STYLES[role.key]}`}>
                      <Icon size={19} />
                    </span>
                    <Badge tone="slate">{count} pengguna</Badge>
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
              Matriks bersifat informatif pada prototype. Role & permission belum dapat diubah
              secara bebas untuk menjaga konsistensi alur demonstrasi.
            </div>
          </SectionCard>

          <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
            {CLUSTERS.map((cluster) => {
              const total = data.users.filter((item) => item.clusterId === cluster.id).length
              return (
                <div key={cluster.id} className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cluster.color }} />
                    {cluster.label}
                  </p>
                  <p className="mt-1.5 text-lg font-extrabold text-slate-800">{total}</p>
                  <p className="text-[9px] text-slate-400">pengguna terhubung</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <UserFormModal
        open={formOpen}
        initial={editing}
        users={data.users}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
      />
    </div>
  )
}
