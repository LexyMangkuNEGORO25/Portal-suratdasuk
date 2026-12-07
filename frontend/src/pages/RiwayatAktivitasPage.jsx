import { useMemo, useState } from 'react'
import {
  Activity,
  Clock3,
  Download,
  Layers3,
  ShieldCheck,
  Users,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import SectionCard from '../components/ui/SectionCard'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Avatar from '../components/ui/Avatar'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { getRoleLabel } from '../data/roles'
import {
  formatDateTime,
  formatRelativeTime,
  isToday,
} from '../utils/format'

const MODULE_TONES = {
  'Arsip Surat': 'blue',
  Keuangan: 'green',
  Inventaris: 'amber',
  Pengadaan: 'purple',
  'Laporan Kegiatan': 'indigo',
  'Arsip Dokumen': 'sky',
  'Manajemen Pengguna': 'slate',
  Autentikasi: 'slate',
  'Riwayat Aktivitas': 'slate',
}

function escapeCsv(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

export default function RiwayatAktivitasPage() {
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')

  const modules = [...new Set(data.aktivitas.map((item) => item.module))].sort()
  const users = [...new Set(data.aktivitas.map((item) => item.userName))].sort()

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return [...data.aktivitas]
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.userName, item.activity, item.module, item.description]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchModule = !moduleFilter || item.module === moduleFilter
        const matchUser = !userFilter || item.userName === userFilter
        return matchSearch && matchModule && matchUser
      })
      .sort((a, b) => new Date(b.time) - new Date(a.time))
  }, [data.aktivitas, search, moduleFilter, userFilter])

  const todayCount = data.aktivitas.filter((item) => isToday(item.time)).length
  const moduleCount = new Set(data.aktivitas.map((item) => item.module)).size
  const userCount = new Set(data.aktivitas.map((item) => item.userName)).size

  function exportCsv() {
    const header = ['Nama Pengguna', 'Role', 'Aktivitas', 'Modul', 'Waktu', 'Keterangan']
    const lines = [
      header,
      ...rows.map((item) => [
        item.userName,
        getRoleLabel(item.userRole),
        item.activity,
        item.module,
        formatDateTime(item.time),
        item.description,
      ]),
    ]
    const csv = lines.map((line) => line.map(escapeCsv).join(',')).join('\r\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'riwayat-aktivitas-demo.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast.success('Riwayat aktivitas diekspor sebagai CSV simulasi.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administrasi Sistem"
        title="Riwayat Aktivitas"
        description="Telusuri jejak aktivitas pengguna pada seluruh modul. Catatan ini dihasilkan dari data demo dan aktivitas yang Anda lakukan di browser."
        badge={<Badge tone="slate">Jejak Audit</Badge>}
        actions={
          <Button variant="secondary" onClick={exportCsv} disabled={rows.length === 0}>
            <Download size={15} />
            Ekspor CSV
          </Button>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Aktivitas" value={data.aktivitas.length} subtitle="Seluruh modul" icon={Activity} tone="blue" />
        <StatCard label="Aktivitas Hari Ini" value={todayCount} subtitle="Berdasarkan waktu perangkat" icon={Clock3} tone="emerald" />
        <StatCard label="Modul Terlibat" value={moduleCount} subtitle="Modul dengan jejak aktivitas" icon={Layers3} tone="purple" />
        <StatCard label="Pengguna Unik" value={userCount} subtitle="Akun yang tercatat" icon={Users} tone="amber" />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-[11px] leading-5 text-blue-800">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" />
        <p>
          Riwayat ini merupakan simulasi audit trail frontend. Tidak ada pengiriman data ke server
          dan tidak ada integrasi dengan log backend Laravel.
        </p>
      </div>

      <SectionCard
        title="Jejak Aktivitas"
        description={`Menampilkan ${rows.length} dari ${data.aktivitas.length} aktivitas.`}
        icon={Activity}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari pengguna, aktivitas, atau keterangan..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <FilterSelect
              value={moduleFilter}
              onChange={setModuleFilter}
              options={modules.map((item) => ({ value: item, label: item }))}
              placeholder="Semua Modul"
              label="Filter modul"
            />
            <FilterSelect
              value={userFilter}
              onChange={setUserFilter}
              options={users.map((item) => ({ value: item, label: item }))}
              placeholder="Semua Pengguna"
              label="Filter pengguna"
            />
          </div>
        </div>

        <DataTable
          rows={rows}
          minWidth="1080px"
          emptyTitle="Aktivitas tidak ditemukan"
          emptyDescription="Ubah kata kunci atau filter untuk melihat aktivitas lain."
          columns={[
            {
              key: 'userName',
              label: 'Nama Pengguna',
              className: 'min-w-[210px]',
              render: (row) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={row.userName} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-800">{row.userName}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{getRoleLabel(row.userRole)}</p>
                  </div>
                </div>
              ),
            },
            {
              key: 'activity',
              label: 'Aktivitas',
              className: 'min-w-[220px]',
              render: (row) => (
                <div>
                  <p className="text-xs font-semibold text-slate-800">{row.activity}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-4 text-slate-400">
                    {row.description}
                  </p>
                </div>
              ),
            },
            {
              key: 'module',
              label: 'Modul',
              render: (row) => (
                <Badge tone={MODULE_TONES[row.module] || 'slate'}>{row.module}</Badge>
              ),
            },
            {
              key: 'time',
              label: 'Waktu',
              render: (row) => (
                <div className="whitespace-nowrap">
                  <p className="text-[11px] font-medium text-slate-600">{formatDateTime(row.time)}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{formatRelativeTime(row.time)}</p>
                </div>
              ),
            },
            {
              key: 'description',
              label: 'Keterangan',
              className: 'min-w-[260px]',
              render: (row) => (
                <span className="text-[11px] leading-5 text-slate-500">{row.description}</span>
              ),
            },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>
            {rows.length} aktivitas ditampilkan • diurutkan dari yang terbaru
          </span>
          <span>Data lokal browser</span>
        </div>
      </SectionCard>
    </div>
  )
}
