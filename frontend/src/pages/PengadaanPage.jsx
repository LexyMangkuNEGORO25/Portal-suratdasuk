import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Eye,
  Plus,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import SectionCard from '../components/ui/SectionCard'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import StatusBadge, { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import PengadaanFormModal from '../components/pengadaan/PengadaanFormModal'
import PengadaanDetailModal from '../components/pengadaan/PengadaanDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster } from '../data/clusters'
import {
  canCreatePengadaan,
  scopeLabel,
  scopePengadaan,
} from '../utils/permissions'
import { formatCompactCurrency, formatCurrency, formatDate } from '../utils/format'
import { PRIORITAS_OPTIONS } from '../utils/status'

function ClusterCell({ clusterId }) {
  const cluster = getCluster(clusterId)
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: cluster?.color || '#94a3b8' }}
      />
      {clusterId}
    </span>
  )
}

function PriorityBadge({ value }) {
  const tone = value === 'Tinggi' ? 'red' : value === 'Sedang' ? 'amber' : 'slate'
  return <Badge tone={tone}>{value}</Badge>
}

export default function PengadaanPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [cluster, setCluster] = useState('')
  const [prioritas, setPrioritas] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  const canCreate = canCreatePengadaan(user)
  const scopedRows = useMemo(() => scopePengadaan(user, data.pengadaan), [user, data.pengadaan])

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return scopedRows
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.kode, item.kebutuhan, item.pengaju, item.keterangan]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchStatus = !status || item.status === status
        const matchCluster = !cluster || item.clusterId === cluster
        const matchPrioritas = !prioritas || item.prioritas === prioritas
        return matchSearch && matchStatus && matchCluster && matchPrioritas
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [scopedRows, search, status, cluster, prioritas])

  const totalNilai = scopedRows.reduce((sum, item) => sum + Number(item.estimasi || 0), 0)
  const diajukan = scopedRows.filter((item) => item.status === 'diajukan').length
  const diverifikasi = scopedRows.filter((item) => item.status === 'diverifikasi').length
  const disetujui = scopedRows.filter((item) => item.status === 'disetujui').length

  const clusterOptions = CLUSTERS.filter((item) =>
    scopedRows.some((row) => row.clusterId === item.id),
  ).map((item) => ({ value: item.id, label: item.label }))

  function handleAction(action, note) {
    if (!selected) return
    const statusMap = { verify: 'diverifikasi', approve: 'disetujui', reject: 'ditolak' }
    const activityMap = {
      verify: 'Memverifikasi pengadaan',
      approve: 'Menyetujui pengadaan',
      reject: 'Menolak pengadaan',
    }
    const defaultNotes = {
      verify: note || 'Diverifikasi oleh Bendahara.',
      approve: note || 'Disetujui oleh Kepala Puskesmas.',
      reject: note,
    }
    const nextStatus = statusMap[action]
    if (!nextStatus) return

    data.updatePengadaan(
      selected.id,
      { status: nextStatus, catatan: defaultNotes[action] },
      {
        activity: activityMap[action],
        description: `${selected.kebutuhan} (${selected.kode}) ${action === 'reject' ? 'ditolak' : action === 'approve' ? 'disetujui' : 'diverifikasi'}.`,
      },
    )
    toast.success(
      action === 'verify'
        ? 'Pengajuan berhasil diverifikasi.'
        : action === 'approve'
          ? 'Pengajuan pengadaan disetujui.'
          : 'Pengajuan pengadaan ditolak.',
    )
    setDetailOpen(false)
    setSelected(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operasional"
        title="Pengadaan"
        description="Kelola pengajuan kebutuhan, pantau verifikasi Bendahara, dan keputusan Kepala Puskesmas."
        badge={
          canCreate ? (
            <Badge tone="green" dot>Pengaju Klaster</Badge>
          ) : user.role === 'bendahara' ? (
            <Badge tone="emerald">Verifikasi Anggaran</Badge>
          ) : (
            <Badge tone="indigo">Persetujuan</Badge>
          )
        }
        actions={
          canCreate ? (
            <Button onClick={() => setFormOpen(true)}>
              <Plus size={15} />
              Ajukan Pengadaan
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pengajuan"
          value={scopedRows.length}
          subtitle={`Estimasi ${formatCompactCurrency(totalNilai)}`}
          icon={ShoppingCart}
          tone="blue"
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={diajukan}
          subtitle="Antrean verifikasi Bendahara"
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Sudah Diverifikasi"
          value={diverifikasi}
          subtitle="Menunggu keputusan Kepala Puskesmas"
          icon={BadgeCheck}
          tone="purple"
        />
        <StatCard
          label="Disetujui"
          value={disetujui}
          subtitle={`Dari ${scopedRows.length} total pengajuan`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <SectionCard
        title="Daftar Pengajuan Pengadaan"
        description={scopeLabel('pengadaan', user)}
        icon={ShoppingCart}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari kode, kebutuhan, atau pengaju..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <FilterSelect
              value={status}
              onChange={setStatus}
              options={[
                { value: 'diajukan', label: 'Diajukan' },
                { value: 'diverifikasi', label: 'Diverifikasi' },
                { value: 'disetujui', label: 'Disetujui' },
                { value: 'ditolak', label: 'Ditolak' },
              ]}
              placeholder="Semua Status"
              label="Filter status pengadaan"
            />
            <FilterSelect
              value={prioritas}
              onChange={setPrioritas}
              options={PRIORITAS_OPTIONS.map((item) => ({ value: item, label: item }))}
              placeholder="Semua Prioritas"
              label="Filter prioritas"
            />
            {clusterOptions.length > 1 ? (
              <FilterSelect
                value={cluster}
                onChange={setCluster}
                options={clusterOptions}
                placeholder="Semua Klaster"
                label="Filter klaster"
              />
            ) : null}
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('')
                setStatus('')
                setCluster('')
                setPrioritas('')
              }}
            >
              <SlidersHorizontal size={14} />
              Reset
            </Button>
          </div>
        </div>

        <DataTable
          rows={rows}
          minWidth="1110px"
          onRowClick={(row) => {
            setSelected(row)
            setDetailOpen(true)
          }}
          emptyTitle="Pengajuan tidak ditemukan"
          emptyDescription="Ubah filter atau ajukan kebutuhan pengadaan baru."
          columns={[
            {
              key: 'kode',
              label: 'Kode',
              render: (row) => (
                <span className="font-mono text-[11px] font-semibold text-slate-500">{row.kode}</span>
              ),
            },
            {
              key: 'kebutuhan',
              label: 'Nama Kebutuhan',
              className: 'min-w-[230px]',
              render: (row) => (
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">{row.kebutuhan}</p>
                  <div className="mt-1">
                    <PriorityBadge value={row.prioritas} />
                  </div>
                </div>
              ),
            },
            {
              key: 'pengaju',
              label: 'Pengaju',
              render: (row) => <span className="text-xs text-slate-600">{row.pengaju}</span>,
            },
            {
              key: 'cluster',
              label: 'Klaster',
              render: (row) => <ClusterCell clusterId={row.clusterId} />,
            },
            {
              key: 'tanggal',
              label: 'Tanggal',
              render: (row) => (
                <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(row.tanggal)}</span>
              ),
            },
            {
              key: 'estimasi',
              label: 'Estimasi',
              className: 'text-right',
              headerClassName: 'text-right',
              render: (row) => (
                <span className="whitespace-nowrap text-xs font-bold text-slate-800">
                  {formatCurrency(row.estimasi)}
                </span>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: 'action',
              label: 'Aksi',
              className: 'w-[60px]',
              render: (row) => (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    setSelected(row)
                    setDetailOpen(true)
                  }}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                  title="Lihat detail"
                  aria-label="Lihat detail pengadaan"
                >
                  <Eye size={15} />
                </button>
              ),
            },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>
            Menampilkan <span className="font-semibold text-slate-600">{rows.length}</span> dari{' '}
            {scopedRows.length} pengajuan
          </span>
          <span>Total estimasi tampil: {formatCurrency(rows.reduce((sum, item) => sum + Number(item.estimasi || 0), 0))}</span>
        </div>
      </SectionCard>

      <PengadaanFormModal
        open={formOpen}
        user={user}
        sequence={data.pengadaan.length + 1}
        onClose={() => setFormOpen(false)}
        onSave={(payload) => {
          data.addPengadaan(payload)
          setFormOpen(false)
          toast.success('Pengajuan pengadaan berhasil dikirim.')
        }}
      />

      <PengadaanDetailModal
        open={detailOpen}
        item={selected}
        onClose={() => {
          setDetailOpen(false)
          setSelected(null)
        }}
        onAction={handleAction}
      />
    </div>
  )
}
