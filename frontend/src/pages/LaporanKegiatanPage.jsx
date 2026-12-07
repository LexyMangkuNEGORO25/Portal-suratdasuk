import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock3,
  Eye,
  FilePenLine,
  FilePlus2,
  FileStack,
  Pencil,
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
import LaporanFormModal from '../components/laporan/LaporanFormModal'
import LaporanDetailModal from '../components/laporan/LaporanDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster } from '../data/clusters'
import {
  canManageLaporan,
  scopeLabel,
  scopeLaporan,
} from '../utils/permissions'
import { formatDate, formatNumber } from '../utils/format'
import { resolveFormAttachment } from '../utils/files'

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

export default function LaporanKegiatanPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [cluster, setCluster] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(null)

  const canManage = canManageLaporan(user)
  const scopedRows = useMemo(() => scopeLaporan(user, data.laporan), [user, data.laporan])

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return scopedRows
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.nama, item.penanggungJawab, item.lokasi, item.ringkasan]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchStatus = !status || item.status === status
        const matchCluster = !cluster || item.clusterId === cluster
        return matchSearch && matchStatus && matchCluster
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [scopedRows, search, status, cluster])

  const draft = scopedRows.filter((item) => item.status === 'draft').length
  const menunggu = scopedRows.filter((item) => item.status === 'menunggu_verifikasi').length
  const disetujui = scopedRows.filter((item) => item.status === 'disetujui').length
  const totalPeserta = scopedRows.reduce((sum, item) => sum + Number(item.peserta || 0), 0)

  const clusterOptions = CLUSTERS.filter((item) =>
    scopedRows.some((row) => row.clusterId === item.id),
  ).map((item) => ({ value: item.id, label: item.label }))

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(item) {
    setDetailOpen(false)
    setSelected(null)
    setEditing(item)
    setFormOpen(true)
  }

  async function handleSave(payload) {
    const { pendingFile, attachment, ...fields } = payload
    let storedAttachment = attachment || null

    try {
      storedAttachment = await resolveFormAttachment(pendingFile, attachment, editing?.attachment)
    } catch {
      toast.error('File laporan gagal disimpan di penyimpanan lokal. Silakan coba lagi.')
      return
    }

    const changes = { ...fields, attachment: storedAttachment }

    if (editing) {
      data.updateLaporan(editing.id, changes, {
        activity: 'Memperbarui laporan kegiatan',
        description: `${changes.nama} diperbarui.`,
      })
      toast.success('Laporan kegiatan berhasil diperbarui.')
    } else {
      data.addLaporan({ ...changes, status: 'draft', catatan: '' })
      toast.success('Laporan baru disimpan sebagai draft.')
    }
    setFormOpen(false)
    setEditing(null)
  }

  function handleAction(action, note) {
    if (!selected) return
    const config =
      action === 'submit'
        ? {
            status: 'menunggu_verifikasi',
            activity: 'Mengirim laporan kegiatan',
            description: `${selected.nama} diajukan untuk diverifikasi Manajemen/TU.`,
            message: 'Laporan dikirim untuk verifikasi Manajemen/TU.',
          }
        : action === 'verify'
          ? {
              status: 'disetujui',
              activity: 'Memverifikasi laporan kegiatan',
              description: `${selected.nama} diverifikasi dan disetujui.`,
              message: 'Laporan kegiatan berhasil diverifikasi.',
            }
          : {
              status: 'revisi',
              activity: 'Meminta revisi laporan kegiatan',
              description: `${selected.nama} dikembalikan untuk revisi.`,
              message: 'Laporan dikembalikan untuk revisi.',
            }

    data.updateLaporan(
      selected.id,
      { status: config.status, catatan: note || selected.catatan || '' },
      { activity: config.activity, description: config.description },
    )
    toast.success(config.message)
    setDetailOpen(false)
    setSelected(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operasional"
        title="Laporan Kegiatan"
        description="Dokumentasikan pelaksanaan kegiatan per klaster, lengkapi laporan, dan pantau proses verifikasinya."
        badge={
          user.role === 'pegawai' ? (
            <Badge tone="sky">Akses baca</Badge>
          ) : canManage ? (
            <Badge tone="green" dot>Dapat mengelola</Badge>
          ) : (
            <Badge tone="indigo">Monitoring</Badge>
          )
        }
        actions={
          canManage ? (
            <Button onClick={openAdd}>
              <FilePlus2 size={15} />
              Tambah Laporan
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Laporan"
          value={scopedRows.length}
          subtitle={`${formatNumber(totalPeserta)} peserta tercatat`}
          icon={FileStack}
          tone="blue"
        />
        <StatCard
          label="Draft"
          value={draft}
          subtitle="Belum dikirim untuk verifikasi"
          icon={FilePenLine}
          tone="amber"
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={menunggu}
          subtitle="Diperiksa Manajemen/TU"
          icon={Clock3}
          tone="purple"
        />
        <StatCard
          label="Disetujui"
          value={disetujui}
          subtitle="Laporan telah diterima"
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      <SectionCard
        title="Daftar Laporan Kegiatan"
        description={scopeLabel('laporan', user)}
        icon={FileStack}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari kegiatan, penanggung jawab, atau lokasi..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <FilterSelect
              value={status}
              onChange={setStatus}
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'menunggu_verifikasi', label: 'Menunggu Verifikasi' },
                { value: 'disetujui', label: 'Disetujui' },
                { value: 'revisi', label: 'Perlu Revisi' },
              ]}
              placeholder="Semua Status"
              label="Filter status laporan"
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
              }}
            >
              <SlidersHorizontal size={14} />
              Reset
            </Button>
          </div>
        </div>

        <DataTable
          rows={rows}
          minWidth="1090px"
          onRowClick={(row) => {
            setSelected(row)
            setDetailOpen(true)
          }}
          emptyTitle="Laporan tidak ditemukan"
          emptyDescription="Ubah filter atau tambahkan laporan kegiatan baru."
          columns={[
            {
              key: 'nama',
              label: 'Nama Kegiatan',
              className: 'min-w-[240px]',
              render: (row) => (
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">{row.nama}</p>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">{row.lokasi}</p>
                </div>
              ),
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
              key: 'penanggungJawab',
              label: 'Penanggung Jawab',
              render: (row) => (
                <span className="whitespace-nowrap text-xs text-slate-600">{row.penanggungJawab}</span>
              ),
            },
            {
              key: 'peserta',
              label: 'Peserta',
              render: (row) => (
                <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
                  {formatNumber(row.peserta)} <span className="font-normal text-slate-400">orang</span>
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
              className: 'w-[90px]',
              render: (row) => (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelected(row)
                      setDetailOpen(true)
                    }}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                    title="Lihat detail"
                    aria-label="Lihat detail laporan"
                  >
                    <Eye size={15} />
                  </button>
                  {canManage &&
                  row.clusterId === user.clusterId &&
                  ['draft', 'revisi'].includes(row.status) ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        openEdit(row)
                      }}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"
                      title="Edit laporan"
                      aria-label="Edit laporan"
                    >
                      <Pencil size={14} />
                    </button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>
            Menampilkan <span className="font-semibold text-slate-600">{rows.length}</span> dari{' '}
            {scopedRows.length} laporan
          </span>
          <span>{scopeLabel('laporan', user)}</span>
        </div>
      </SectionCard>

      <LaporanFormModal
        open={formOpen}
        initial={editing}
        user={user}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
      />

      <LaporanDetailModal
        open={detailOpen}
        item={selected}
        onClose={() => {
          setDetailOpen(false)
          setSelected(null)
        }}
        onEdit={openEdit}
        onAction={handleAction}
      />
    </div>
  )
}
