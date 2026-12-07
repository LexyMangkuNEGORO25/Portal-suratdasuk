import { useMemo, useState } from 'react'
import {
  Download,
  Eye,
  FileText,
  Files,
  FolderOpen,
  Layers3,
  Plus,
  SlidersHorizontal,
  UploadCloud,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import SectionCard from '../components/ui/SectionCard'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import DokumenFormModal from '../components/dokumen/DokumenFormModal'
import DokumenDetailModal from '../components/dokumen/DokumenDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster, getClusterLabel } from '../data/clusters'
import { canUploadDokumen, scopeDokumen, scopeLabel } from '../utils/permissions'
import { formatDate } from '../utils/format'
import { KATEGORI_DOKUMEN } from '../utils/status'
import {
  downloadBlob,
  getAttachmentBlob,
  resolveFormAttachment,
  simulatedTextFile,
  simulationFileName,
} from '../utils/files'

const TYPE_STYLES = {
  PDF: 'bg-rose-50 text-rose-600 ring-rose-100',
  DOC: 'bg-blue-50 text-blue-600 ring-blue-100',
  DOCX: 'bg-blue-50 text-blue-600 ring-blue-100',
  XLSX: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  PPTX: 'bg-amber-50 text-amber-600 ring-amber-100',
  JPG: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  JPEG: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  PNG: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
}

function DocumentIcon({ tipe }) {
  return (
    <span
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${
        TYPE_STYLES[tipe] || 'bg-slate-50 text-slate-600 ring-slate-200'
      }`}
    >
      <FileText size={21} />
    </span>
  )
}

export default function ArsipDokumenPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [kategori, setKategori] = useState('')
  const [cluster, setCluster] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  const canUpload = canUploadDokumen(user)
  const scopedRows = useMemo(() => scopeDokumen(user, data.dokumen), [user, data.dokumen])

  const rows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return scopedRows
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.nama, item.kategori, item.pengunggah, item.deskripsi, item.fileName]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchKategori = !kategori || item.kategori === kategori
        const matchCluster = !cluster || item.clusterId === cluster
        return matchSearch && matchKategori && matchCluster
      })
      .sort((a, b) => new Date(b.tanggalUnggah) - new Date(a.tanggalUnggah))
  }, [scopedRows, search, kategori, cluster])

  const categoryCount = new Set(scopedRows.map((item) => item.kategori)).size
  const clusterCount = new Set(scopedRows.map((item) => item.clusterId)).size
  const recentCount = scopedRows.filter(
    (item) => Date.now() - new Date(item.tanggalUnggah).getTime() <= 30 * 86400000,
  ).length

  const clusterOptions = CLUSTERS.filter((item) =>
    scopedRows.some((row) => row.clusterId === item.id),
  ).map((item) => ({ value: item.id, label: item.label }))

  async function handleDownload(item) {
    const blob = await getAttachmentBlob(item.attachment)
    if (blob) {
      downloadBlob(blob, item.attachment.fileName || item.fileName)
      data.logActivity(
        'Mengunduh dokumen',
        'Arsip Dokumen',
        `Dokumen ${item.nama} diunduh dari penyimpanan lokal.`,
      )
      toast.success('Dokumen berhasil diunduh.')
      return
    }

    const content = [
      'PORTAL SATU PINTU — UPT PUSKESMAS DASUK',
      '========================================',
      '',
      'SIMULASI UNDUHAN DOKUMEN',
      '',
      `Nama Dokumen   : ${item.nama}`,
      `Nama File      : ${item.fileName}`,
      `Kategori       : ${item.kategori}`,
      `Klaster        : ${getClusterLabel(item.clusterId)}`,
      `Pengunggah     : ${item.pengunggah}`,
      `Tanggal Unggah : ${formatDate(item.tanggalUnggah)}`,
      `Ukuran         : ${item.ukuran}`,
      '',
      'Deskripsi:',
      item.deskripsi || '-',
      '',
      '----------------------------------------',
      'Berkas ini hanya simulasi frontend dan bukan dokumen resmi.',
      'Tidak ada file yang diambil dari server atau database.',
    ].join('\n')

    downloadBlob(simulatedTextFile(content), simulationFileName(item.fileName))
    data.logActivity(
      'Mengunduh dokumen',
      'Arsip Dokumen',
      `Simulasi unduhan dokumen ${item.nama}.`,
    )
    toast.info('File asli tidak tersedia. Berkas teks simulasi telah diunduh.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Administrasi"
        title="Arsip Dokumen Umum"
        description="Telusuri SOP, panduan, surat keputusan, formulir, dan dokumen pendukung lainnya. Semua file pada demo ini bersifat simulasi."
        badge={
          canUpload ? (
            <Badge tone="green" dot>Dapat mengunggah</Badge>
          ) : (
            <Badge tone="sky">Akses baca & unduh</Badge>
          )
        }
        actions={
          canUpload ? (
            <Button onClick={() => setFormOpen(true)}>
              <Plus size={15} />
              Unggah Dokumen
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
        {[
          {
            label: 'Total Dokumen',
            value: scopedRows.length,
            icon: Files,
            className: 'border-blue-100 bg-blue-50 text-blue-700',
          },
          {
            label: 'Kategori',
            value: categoryCount,
            icon: Layers3,
            className: 'border-indigo-100 bg-indigo-50 text-indigo-700',
          },
          {
            label: 'Unggahan 30 Hari',
            value: recentCount,
            icon: UploadCloud,
            className: 'border-emerald-100 bg-emerald-50 text-emerald-700',
          },
          {
            label: 'Klaster',
            value: clusterCount,
            icon: FolderOpen,
            className: 'border-amber-100 bg-amber-50 text-amber-700',
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className={`flex items-center gap-3 rounded-2xl border p-4 ${card.className}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm">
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
        title="Koleksi Dokumen"
        description={scopeLabel('dokumen', user)}
        icon={FolderOpen}
        noPadding
      >
        <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari nama dokumen, kategori, atau pengunggah..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <FilterSelect
              value={kategori}
              onChange={setKategori}
              options={KATEGORI_DOKUMEN.map((item) => ({ value: item, label: item }))}
              placeholder="Semua Kategori"
              label="Filter kategori dokumen"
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
                setCluster('')
              }}
            >
              <SlidersHorizontal size={14} />
              Reset
            </Button>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="Dokumen tidak ditemukan"
            description="Ubah kata kunci atau filter untuk melihat dokumen lainnya."
          />
        ) : (
          <div className="grid gap-3.5 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((item) => {
              const clusterInfo = getCluster(item.clusterId)
              return (
                <article
                  key={item.id}
                  onClick={() => {
                    setSelected(item)
                    setDetailOpen(true)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelected(item)
                      setDetailOpen(true)
                    }
                  }}
                  tabIndex={0}
                  className="group flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <DocumentIcon tipe={item.tipe} />
                    <Badge tone="slate">{item.kategori}</Badge>
                  </div>

                  <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-5 text-slate-900 group-hover:text-brand-800">
                    {item.nama}
                  </h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-5 text-slate-500">
                    {item.deskripsi || 'Tidak ada deskripsi.'}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: clusterInfo?.color || '#94a3b8' }}
                      />
                      {item.clusterId}
                    </span>
                    <span>•</span>
                    <span>{formatDate(item.tanggalUnggah)}</span>
                    <span>•</span>
                    <span>{item.ukuran}</span>
                  </div>
                  <p className="mt-1 truncate text-[10px] text-slate-400">Oleh {item.pengunggah}</p>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-mono text-[9px] text-slate-400">{item.tipe}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSelected(item)
                          setDetailOpen(true)
                        }}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-700"
                        title="Lihat detail"
                        aria-label={`Lihat detail ${item.nama}`}
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          handleDownload(item)
                        }}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                        title="Unduh simulasi"
                        aria-label={`Unduh ${item.nama}`}
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
          <span>
            Menampilkan <span className="font-semibold text-slate-600">{rows.length}</span> dari{' '}
            {scopedRows.length} dokumen
          </span>
          <span>Lampiran tersimpan lokal di browser (simulasi)</span>
        </div>
      </SectionCard>

      <DokumenFormModal
        open={formOpen}
        user={user}
        onClose={() => setFormOpen(false)}
        onSave={async (payload) => {
          const { pendingFile, ...fields } = payload
          try {
            const attachment = await resolveFormAttachment(pendingFile, null, null)
            data.addDokumen({
              ...fields,
              attachment,
              fileName: attachment?.fileName || fields.fileName,
              tipe: attachment?.fileFormat || fields.tipe,
              ukuran: attachment?.fileSizeLabel || fields.ukuran,
            })
            setFormOpen(false)
            toast.success('Dokumen dan lampiran ditambahkan ke arsip demo.')
          } catch {
            toast.error('File dokumen gagal disimpan di penyimpanan lokal. Silakan coba lagi.')
          }
        }}
      />

      <DokumenDetailModal
        open={detailOpen}
        item={selected}
        onClose={() => {
          setDetailOpen(false)
          setSelected(null)
        }}
      />
    </div>
  )
}
