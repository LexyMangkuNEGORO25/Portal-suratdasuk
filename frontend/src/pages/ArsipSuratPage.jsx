import { useMemo, useState } from 'react'
import { Archive, Eye, FilePlus2, Pencil, SlidersHorizontal } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import SectionCard from '../components/ui/SectionCard'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import StatusBadge, { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import WorkflowBanner from '../components/surat/WorkflowBanner'
import SuratFormModal from '../components/surat/SuratFormModal'
import SuratDetailModal from '../components/surat/SuratDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster, getClusterLabel } from '../data/clusters'
import { getRoleLabel } from '../data/roles'
import { KATEGORI_SURAT } from '../utils/status'
import { formatDate } from '../utils/format'
import { resolveFormAttachment } from '../utils/files'
import {
  canEditSurat,
  canManageSurat,
  scopeLabel,
  scopeSurat,
} from '../utils/permissions'

const STATUS_FILTERS = [
  { value: 'draft', label: 'Draft' },
  { value: 'menunggu_tu', label: 'Menunggu Pemeriksaan TU' },
  { value: 'menunggu_kepala', label: 'Menunggu Kepala Puskesmas' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'revisi', label: 'Perlu Revisi' },
]

function ClusterCell({ clusterId }) {
  const cluster = getCluster(clusterId)
  if (!cluster) return <span className="text-xs text-slate-400">-</span>
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cluster.color }} />
      {cluster.id}
      <span className="hidden text-slate-400 lg:inline">• {cluster.name}</span>
    </span>
  )
}

export default function ArsipSuratPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [kategoriFilter, setKategoriFilter] = useState('')
  const [clusterFilter, setClusterFilter] = useState('')
  const [detailOpen, setDetailOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const scopedRows = useMemo(() => scopeSurat(user, data.surat), [user, data.surat])
  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return scopedRows
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.nomor, item.judul, item.pengirim, item.kategori]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchStatus = !statusFilter || item.status === statusFilter
        const matchKategori = !kategoriFilter || item.kategori === kategoriFilter
        const matchCluster = !clusterFilter || item.clusterId === clusterFilter
        return matchSearch && matchStatus && matchKategori && matchCluster
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [scopedRows, search, statusFilter, kategoriFilter, clusterFilter])

  const canManage = canManageSurat(user)
  const counts = {
    total: scopedRows.length,
    menunggu: scopedRows.filter((item) => ['menunggu_tu', 'menunggu_kepala'].includes(item.status))
      .length,
    disetujui: scopedRows.filter((item) => item.status === 'disetujui').length,
    revisi: scopedRows.filter((item) => item.status === 'revisi').length,
  }

  const clusterOptions = CLUSTERS.filter((cluster) =>
    scopedRows.some((item) => item.clusterId === cluster.id),
  ).map((cluster) => ({ value: cluster.id, label: cluster.label }))

  function openDetail(surat) {
    setSelected(surat)
    setDetailOpen(true)
  }

  function openAdd() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(surat) {
    setDetailOpen(false)
    setEditing(surat)
    setFormOpen(true)
  }

  async function handleSave(payload) {
    const { pendingFile, attachment, ...fields } = payload
    let storedAttachment = attachment || null

    try {
      storedAttachment = await resolveFormAttachment(pendingFile, attachment, editing?.attachment)
    } catch {
      toast.error('File surat gagal disimpan di penyimpanan lokal. Silakan coba lagi.')
      return
    }

    const changes = {
      ...fields,
      attachment: storedAttachment,
      lampiran: storedAttachment?.fileName || fields.lampiran || '',
    }

    if (editing) {
      data.updateSurat(editing.id, changes, {
        activity: 'Memperbarui surat',
        description: `${changes.judul} (${changes.nomor}) diperbarui.`,
      })
      toast.success('Perubahan surat disimpan pada penyimpanan lokal.')
    } else {
      data.addSurat({
        ...changes,
        status: 'draft',
        riwayat: [
          {
            status: 'draft',
            actor: user.name,
            role: 'Kepala Klaster',
            at: new Date().toISOString(),
            note: 'Draft surat dibuat.',
          },
        ],
      })
      toast.success('Surat baru ditambahkan sebagai draft.')
    }
    setFormOpen(false)
    setEditing(null)
  }

  function handleAction(action, note) {
    if (!selected) return
    const now = new Date().toISOString()
    const roleLabel = getRoleLabel(user.role)
    const actorRole =
      action === 'approve' ? 'Kepala Puskesmas' : action === 'verify' ? 'Manajemen/TU' : 'Kepala Klaster'

    const actionMap = {
      submit: {
        status: 'menunggu_tu',
        activity: 'Mengajukan surat',
        log: 'diajukan kepada Manajemen/TU untuk diperiksa.',
        note: note || 'Surat diajukan kepada Manajemen/TU untuk diperiksa.',
      },
      verify: {
        status: 'menunggu_kepala',
        activity: 'Meneruskan surat ke Kepala Puskesmas',
        log: 'selesai diperiksa Manajemen/TU dan diteruskan ke Kepala Puskesmas.',
        note: note || 'Pemeriksaan Manajemen/TU selesai. Surat diteruskan kepada Kepala Puskesmas.',
      },
      approve: {
        status: 'disetujui',
        activity: 'Menyetujui surat',
        log: 'disetujui oleh Kepala Puskesmas.',
        note: note || 'Surat disetujui dan dapat didistribusikan.',
      },
      revision: {
        status: 'revisi',
        activity: 'Meminta revisi surat',
        log: 'dikembalikan untuk revisi.',
        note,
      },
    }

    const config = actionMap[action]
    if (!config) return

    const event = {
      status: config.status,
      actor: user.name,
      role: actorRole || roleLabel,
      at: now,
      note: config.note,
    }

    data.updateSurat(
      selected.id,
      {
        status: config.status,
        catatan: action === 'revision' ? note : selected.catatan || '',
        riwayat: [...(selected.riwayat || []), event],
      },
      {
        activity: config.activity,
        description: `${selected.judul} (${selected.nomor}) ${config.log}`,
      },
    )

    toast.success(
      action === 'approve'
        ? 'Surat berhasil disetujui.'
        : action === 'revision'
          ? 'Surat dikembalikan untuk revisi.'
          : action === 'verify'
            ? 'Surat diteruskan ke Kepala Puskesmas.'
            : 'Surat diajukan ke Manajemen/TU.',
    )
    setDetailOpen(false)
    setSelected(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administrasi"
        title="Arsip Surat Penting"
        description="Kelola surat dinas, pantau posisi persetujuan, dan lengkapi dokumen administrasi. Seluruh perubahan tersimpan pada penyimpanan lokal browser."
        badge={
          user.role === 'pegawai' ? (
            <Badge tone="sky">Akses baca</Badge>
          ) : canManage ? (
            <Badge tone="green" dot>Dapat mengelola</Badge>
          ) : (
            <Badge tone="indigo">Mode persetujuan</Badge>
          )
        }
        actions={
          canManage ? (
            <Button onClick={openAdd}>
              <FilePlus2 size={15} />
              Tambah Surat
            </Button>
          ) : null
        }
      />

      <WorkflowBanner />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Total Surat', value: counts.total, tone: 'text-blue-700 bg-blue-50 border-blue-100' },
          { label: 'Dalam Proses', value: counts.menunggu, tone: 'text-amber-700 bg-amber-50 border-amber-100' },
          { label: 'Disetujui', value: counts.disetujui, tone: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
          { label: 'Perlu Revisi', value: counts.revisi, tone: 'text-rose-700 bg-rose-50 border-rose-100' },
        ].map((item) => (
          <div key={item.label} className={`rounded-xl border px-4 py-3 ${item.tone}`}>
            <p className="text-[10px] font-bold uppercase tracking-wide opacity-60">{item.label}</p>
            <p className="mt-1 text-xl font-extrabold">{item.value}</p>
          </div>
        ))}
      </div>

      <SectionCard
        title="Daftar Surat"
        description={scopeLabel('surat', user)}
        icon={Archive}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nomor, judul, atau pengirim..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <FilterSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTERS}
              placeholder="Semua Status"
              label="Filter status"
            />
            <FilterSelect
              value={kategoriFilter}
              onChange={setKategoriFilter}
              options={KATEGORI_SURAT.map((kategori) => ({ value: kategori, label: kategori }))}
              placeholder="Semua Kategori"
              label="Filter kategori"
            />
            {clusterOptions.length > 1 ? (
              <FilterSelect
                value={clusterFilter}
                onChange={setClusterFilter}
                options={clusterOptions}
                placeholder="Semua Klaster"
                label="Filter klaster"
              />
            ) : null}
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('')
                setStatusFilter('')
                setKategoriFilter('')
                setClusterFilter('')
              }}
              className="justify-center"
            >
              <SlidersHorizontal size={14} />
              Reset
            </Button>
          </div>
        </div>

        <DataTable
          rows={rows}
          minWidth="1080px"
          onRowClick={openDetail}
          emptyTitle="Surat tidak ditemukan"
          emptyDescription="Ubah kata kunci atau filter untuk melihat surat lainnya."
          columns={[
            {
              key: 'nomor',
              label: 'Nomor Surat',
              className: 'w-[180px]',
              render: (row) => (
                <span className="font-mono text-[11px] font-semibold text-slate-600">{row.nomor}</span>
              ),
            },
            {
              key: 'judul',
              label: 'Judul Surat',
              className: 'min-w-[260px]',
              render: (row) => (
                <div>
                  <p className="line-clamp-1 text-[13px] font-semibold text-slate-800">{row.judul}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{row.pengirim}</p>
                </div>
              ),
            },
            {
              key: 'kategori',
              label: 'Kategori',
              render: (row) => <Badge tone="slate">{row.kategori}</Badge>,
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
                <span className="whitespace-nowrap text-xs text-slate-500">
                  {formatDate(row.tanggal)}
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
              className: 'w-[100px]',
              render: (row) => (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      openDetail(row)
                    }}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                    title="Lihat detail"
                    aria-label="Lihat detail surat"
                  >
                    <Eye size={15} />
                  </button>
                  {canEditSurat(user, row) && ['draft', 'revisi'].includes(row.status) ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        openEdit(row)
                      }}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"
                      title="Edit surat"
                      aria-label="Edit surat"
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
            {scopedRows.length} surat
          </span>
          <span>{getClusterLabel(user.clusterId) || 'Lingkup sesuai hak akses'}</span>
        </div>
      </SectionCard>

      <SuratDetailModal
        open={detailOpen}
        surat={selected}
        onClose={() => {
          setDetailOpen(false)
          setSelected(null)
        }}
        onEdit={openEdit}
        onAction={handleAction}
      />

      <SuratFormModal
        open={formOpen}
        user={user}
        initial={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
      />
    </div>
  )
}
