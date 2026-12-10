import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Package,
  PackagePlus,
  Pencil,
  SlidersHorizontal,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import SectionCard from '../components/ui/SectionCard'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import StatusBadge, { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import InventarisFormModal from '../components/inventaris/InventarisFormModal'
import InventarisDetailModal from '../components/inventaris/InventarisDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster } from '../data/clusters'
import {
  canManageInventaris,
  scopeInventaris,
  scopeLabel,
} from '../utils/permissions'
import { KATEGORI_INVENTARIS, KONDISI_OPTIONS } from '../utils/status'
import { formatDate, formatNumber } from '../utils/format'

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

export default function InventarisPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [kategori, setKategori] = useState('')
  const [kondisi, setKondisi] = useState('')
  const [cluster, setCluster] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  const canManage = canManageInventaris(user)
  const scopedRows = useMemo(() => scopeInventaris(user, data.inventaris), [user, data.inventaris])

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return scopedRows
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.kode, item.nama, item.lokasi, item.kategori]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchKategori = !kategori || item.kategori === kategori
        const matchKondisi = !kondisi || item.kondisi === kondisi
        const matchCluster = !cluster || item.clusterId === cluster
        return matchSearch && matchKategori && matchKondisi && matchCluster
      })
      .sort((a, b) => a.kode.localeCompare(b.kode))
  }, [scopedRows, search, kategori, kondisi, cluster])

  const totalUnit = scopedRows.reduce((sum, item) => sum + Number(item.jumlah || 0), 0)
  const goodUnits = scopedRows
    .filter((item) => item.kondisi === 'baik')
    .reduce((sum, item) => sum + Number(item.jumlah || 0), 0)
  const attentionItems = scopedRows.filter((item) => item.kondisi !== 'baik').length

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

  function handleSave(payload) {
    if (editing) {
      data.updateInventaris(editing.id, payload)
      toast.success('Data inventaris berhasil diperbarui.')
    } else {
      data.addInventaris(payload)
      toast.success('Barang inventaris baru ditambahkan.')
    }
    setFormOpen(false)
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operasional"
        title="Inventaris"
        description="Kelola daftar barang, kondisi, jumlah, dan lokasi penyimpanan aset puskesmas. Data tersimpan pada penyimpanan lokal browser."
        badge={
          canManage ? (
            <Badge tone="green" dot>Dapat mengelola</Badge>
          ) : (
            <Badge tone="indigo">Monitoring</Badge>
          )
        }
        actions={
          canManage ? (
            <Button onClick={openAdd}>
              <PackagePlus size={15} />
              Tambah Barang
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {[
          {
            label: 'Jenis Barang',
            value: formatNumber(scopedRows.length),
            icon: Package,
            className: 'border-blue-100 bg-blue-50 text-blue-700',
            iconClass: 'bg-white text-blue-600',
          },
          {
            label: 'Total Unit',
            value: formatNumber(totalUnit),
            icon: Boxes,
            className: 'border-indigo-100 bg-indigo-50 text-indigo-700',
            iconClass: 'bg-white text-indigo-600',
          },
          {
            label: 'Kondisi Baik',
            value: formatNumber(goodUnits),
            icon: CheckCircle2,
            className: 'border-emerald-100 bg-emerald-50 text-emerald-700',
            iconClass: 'bg-white text-emerald-600',
          },
          {
            label: 'Perlu Perhatian',
            value: formatNumber(attentionItems),
            icon: AlertTriangle,
            className: 'border-amber-100 bg-amber-50 text-amber-700',
            iconClass: 'bg-white text-amber-600',
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className={`flex items-center gap-3 rounded-2xl border p-4 ${card.className}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl shadow-sm ${card.iconClass}`}>
                <Icon size={19} />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide opacity-60">{card.label}</p>
                <p className="mt-0.5 text-xl font-extrabold">{card.value}</p>
              </div>
            </div>
          )
        })}
      </div>

      <SectionCard
        title="Daftar Inventaris"
        description={scopeLabel('inventaris', user)}
        icon={Boxes}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari kode, nama barang, atau lokasi..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <FilterSelect
              value={kategori}
              onChange={setKategori}
              options={KATEGORI_INVENTARIS.map((item) => ({ value: item, label: item }))}
              placeholder="Semua Kategori"
              label="Filter kategori"
            />
            <FilterSelect
              value={kondisi}
              onChange={setKondisi}
              options={KONDISI_OPTIONS}
              placeholder="Semua Kondisi"
              label="Filter kondisi"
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
                setKategori('')
                setKondisi('')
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
          minWidth="1060px"
          onRowClick={(row) => {
            setSelected(row)
            setDetailOpen(true)
          }}
          emptyTitle="Barang tidak ditemukan"
          emptyDescription="Ubah kata kunci atau filter untuk melihat data inventaris lainnya."
          columns={[
            {
              key: 'kode',
              label: 'Kode',
              render: (row) => (
                <span className="font-mono text-[11px] font-semibold text-slate-500">{row.kode}</span>
              ),
            },
            {
              key: 'nama',
              label: 'Nama Barang',
              className: 'min-w-[220px]',
              render: (row) => (
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">{row.nama}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{row.kategori}</p>
                </div>
              ),
            },
            {
              key: 'kategori',
              label: 'Kategori',
              render: (row) => <Badge tone="slate">{row.kategori}</Badge>,
            },
            {
              key: 'jumlah',
              label: 'Jumlah',
              render: (row) => (
                <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
                  {formatNumber(row.jumlah)} <span className="font-normal text-slate-400">{row.satuan}</span>
                </span>
              ),
            },
            {
              key: 'kondisi',
              label: 'Kondisi',
              render: (row) => <StatusBadge status={row.kondisi} />,
            },
            {
              key: 'lokasi',
              label: 'Lokasi',
              render: (row) => <span className="text-xs text-slate-600">{row.lokasi}</span>,
            },
            {
              key: 'cluster',
              label: 'Klaster',
              render: (row) => <ClusterCell clusterId={row.clusterId} />,
            },
            {
              key: 'tanggal',
              label: 'Pengadaan',
              render: (row) => (
                <span className="whitespace-nowrap text-[11px] text-slate-500">
                  {formatDate(row.tanggalPengadaan)}
                </span>
              ),
            },
            ...(canManage
              ? [
                  {
                    key: 'action',
                    label: 'Aksi',
                    className: 'w-[60px]',
                    render: (row) => (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          openEdit(row)
                        }}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"
                        title="Edit barang"
                        aria-label="Edit barang"
                      >
                        <Pencil size={14} />
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>
            Menampilkan <span className="font-semibold text-slate-600">{rows.length}</span> dari{' '}
            {scopedRows.length} jenis barang
          </span>
          <span>{scopeLabel('inventaris', user)}</span>
        </div>
      </SectionCard>

      <InventarisFormModal
        open={formOpen}
        initial={editing}
        user={user}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
      />

      <InventarisDetailModal
        open={detailOpen}
        item={selected}
        canEdit={canManage}
        onClose={() => {
          setDetailOpen(false)
          setSelected(null)
        }}
        onEdit={openEdit}
      />
    </div>
  )
}
