import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  Download,
  Eye,
  FileText,
  HardDrive,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import Button from './Button'
import { Badge } from './Badge'
import useToast from '../../hooks/useToast'
import {
  downloadBlob,
  formatFileSize,
  getAttachmentBlob,
  getFileFormat,
  isPreviewableFormat,
  simulatedTextFile,
  simulationFileName,
} from '../../utils/files'

function PreviewOverlay({ preview, onClose, onDownload, downloading }) {
  const [zoom, setZoom] = useState(1)
  const isImage = ['JPG', 'JPEG', 'PNG'].includes(preview.format)
  const isPdf = preview.format === 'PDF'

  useEffect(() => {
    setZoom(1)
  }, [preview.open, preview.url])

  useEffect(() => {
    if (!preview.open) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [preview.open, onClose])

  if (!preview.open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-navy-950/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${preview.name}`}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <FileText size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-all text-sm font-bold text-slate-900">{preview.name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge tone="blue">{preview.format}</Badge>
                <span className="text-[10px] text-slate-400">Pratinjau lokal dari IndexedDB</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isImage ? (
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:opacity-40"
                  disabled={zoom <= 0.5}
                  aria-label="Perkecil gambar"
                  title="Perkecil"
                >
                  <ZoomOut size={15} />
                </button>
                <span className="min-w-[3rem] text-center text-[11px] font-bold text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:opacity-40"
                  disabled={zoom >= 2.5}
                  aria-label="Perbesar gambar"
                  title="Perbesar"
                >
                  <ZoomIn size={15} />
                </button>
                {zoom !== 1 ? (
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
                    aria-label="Reset zoom"
                    title="Reset 100%"
                  >
                    <RotateCcw size={14} />
                  </button>
                ) : null}
              </div>
            ) : null}

            <Button size="sm" onClick={onDownload} loading={downloading}>
              {downloading ? null : <Download size={14} />}
              Unduh
            </Button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Tutup pratinjau"
            >
              <X size={16} />
              <span className="hidden sm:inline">Tutup</span>
            </button>
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-auto bg-slate-100 p-3 sm:p-5">
          {isPdf ? (
            <iframe
              src={`${preview.url}#navpanes=0`}
              title={`Pratinjau ${preview.name}`}
              className="h-[68vh] w-full rounded-xl border border-slate-200 bg-white"
            />
          ) : isImage ? (
            <div className="flex min-h-[50vh] items-center justify-center overflow-auto">
              <img
                src={preview.url}
                alt={`Pratinjau ${preview.name}`}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-h-[68vh] w-auto max-w-full rounded-xl border border-slate-200 bg-white object-contain shadow-sm transition-transform duration-150"
              />
            </div>
          ) : (
            <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <FileText size={28} />
              </span>
              <h5 className="mt-4 text-sm font-bold text-slate-900">
                Pratinjau langsung belum didukung untuk format {preview.format}
              </h5>
              <p className="mt-1.5 max-w-md text-xs leading-5 text-slate-500">
                File asli sudah tersimpan di penyimpanan lokal browser. Silakan unduh dokumen untuk
                membukanya menggunakan Microsoft Word atau aplikasi pembaca dokumen lainnya.
              </p>
              <Button className="mt-4" onClick={onDownload} loading={downloading}>
                {downloading ? null : <Download size={15} />}
                Unduh Dokumen
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function AttachmentPanel({
  attachment = null,
  fallbackName = '',
  fallbackFormat = '',
  fallbackSize = '',
  title = 'Lampiran Dokumen',
  contextTitle = '',
  fallbackLines = [],
  onDownloaded,
}) {
  const toast = useToast()
  const [loading, setLoading] = useState('')
  const [preview, setPreview] = useState({ open: false, url: '', format: '', name: '' })
  const objectUrlRef = useRef('')

  const fileName = attachment?.fileName || fallbackName
  const format =
    attachment?.fileFormat || fallbackFormat || (fileName ? getFileFormat(fileName) : '')
  const size =
    attachment?.fileSizeLabel ||
    (attachment?.fileSize ? formatFileSize(attachment.fileSize) : fallbackSize)
  const stored = Boolean(attachment?.fileId)

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    },
    [],
  )

  function closePreview() {
    setPreview((prev) => {
      if (prev.url) {
        URL.revokeObjectURL(prev.url)
        objectUrlRef.current = ''
      }
      return { open: false, url: '', format: '', name: '' }
    })
  }

  async function handleView() {
    if (!fileName) return
    if (!stored) {
      toast.info('File ini hanya memiliki metadata demo. Silakan unduh berkas simulasi.')
      return
    }
    if (!isPreviewableFormat(format)) {
      setPreview({ open: true, url: '', format, name: fileName })
      return
    }

    setLoading('view')
    try {
      const blob = await getAttachmentBlob(attachment)
      if (!blob) {
        toast.error('File tidak ditemukan di penyimpanan lokal. Silakan unggah ulang.')
        return
      }
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      const url = URL.createObjectURL(blob)
      objectUrlRef.current = url
      setPreview({ open: true, url, format, name: fileName })
    } catch {
      toast.error('Pratinjau gagal dibuka pada browser ini.')
    } finally {
      setLoading('')
    }
  }

  async function handleDownload() {
    if (!fileName) return
    setLoading('download')

    try {
      const blob = await getAttachmentBlob(attachment)
      if (blob) {
        downloadBlob(blob, fileName)
        toast.success('Dokumen berhasil diunduh.')
        onDownloaded?.('file')
        return
      }

      const lines =
        fallbackLines.length > 0
          ? fallbackLines
          : [
              'PORTAL SATU PINTU — UPT PUSKESMAS DASUK',
              '========================================',
              '',
              'SIMULASI UNDUHAN LAMPIRAN',
              '',
              `Konteks      : ${contextTitle || '-'}`,
              `Nama File    : ${fileName}`,
              `Format       : ${format || '-'}`,
              `Ukuran       : ${size || 'Tidak tercatat'}`,
              '',
              'File asli tidak tersedia pada data demo ini.',
              'Berkas teks ini dibuat otomatis oleh prototipe frontend.',
              'Tidak ada file yang diambil dari server atau database.',
            ]

      downloadBlob(simulatedTextFile(lines), simulationFileName(fileName))
      toast.info('File asli tidak tersedia. Berkas teks simulasi telah diunduh.')
      onDownloaded?.('simulation')
    } catch {
      toast.error('Gagal mengunduh lampiran.')
    } finally {
      setLoading('')
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900">{title}</h4>
        {fileName ? (
          <Badge tone={stored ? 'green' : 'amber'} dot>
            {stored ? 'File tersimpan lokal' : 'Metadata simulasi'}
          </Badge>
        ) : (
          <Badge tone="slate">Belum ada lampiran</Badge>
        )}
      </div>

      {fileName ? (
        <>
          <div className="mt-3 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
              <FileText size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="break-all text-xs font-bold leading-5 text-slate-800">{fileName}</p>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] sm:grid-cols-3">
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Format</dt>
                  <dd className="mt-0.5 font-bold text-slate-600">{format || '-'}</dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Ukuran</dt>
                  <dd className="mt-0.5 font-bold text-slate-600">
                    {size || 'Tidak tercatat'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-wide text-slate-400">Penyimpanan</dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-bold text-slate-600">
                    <HardDrive size={11} />
                    {stored ? 'IndexedDB lokal' : 'Metadata demo'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              onClick={handleView}
              loading={loading === 'view'}
              className="sm:flex-1"
            >
              {loading === 'view' ? null : <Eye size={15} />}
              Lihat Dokumen
            </Button>
            <Button
              onClick={handleDownload}
              loading={loading === 'download'}
              className="sm:flex-1"
            >
              {loading === 'download' ? null : <Download size={15} />}
              Unduh Dokumen
            </Button>
          </div>

          <p className="mt-2.5 flex items-start gap-1.5 text-[10px] leading-4 text-amber-700">
            <AlertTriangle size={12} className="mt-0.5 shrink-0" />
            {stored
              ? 'File disimpan sebagai Blob di IndexedDB browser. Belum dikirim ke API atau database.'
              : 'Lampiran contoh hanya berupa metadata. Unduhan menghasilkan berkas teks simulasi.'}
          </p>
        </>
      ) : (
        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">
          Belum ada file yang dilampirkan pada data ini.
        </p>
      )}

      <PreviewOverlay
        preview={preview}
        onClose={closePreview}
        onDownload={handleDownload}
        downloading={loading === 'download'}
      />
    </section>
  )
}
