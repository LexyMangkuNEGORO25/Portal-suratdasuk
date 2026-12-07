import { FileText } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Badge } from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import AttachmentPanel from '../ui/AttachmentPanel'
import useData from '../../hooks/useData'
import { getClusterLabel } from '../../data/clusters'
import { formatDate } from '../../utils/format'

export default function DokumenDetailModal({ open, item, onClose }) {
  const data = useData()

  if (!item) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Dokumen Umum"
      description={item.fileName}
      icon={FileText}
      size="md"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                {item.kategori} • {item.tipe}
              </p>
              <h3 className="mt-1 text-base font-bold leading-6 text-slate-900">{item.nama}</h3>
              <p className="mt-1 text-[11px] text-slate-500">
                {item.ukuran} • diunggah {formatDate(item.tanggalUnggah)}
              </p>
            </div>
            <Badge tone="blue">{item.tipe}</Badge>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <InfoRow label="Kategori" value={<Badge tone="slate">{item.kategori}</Badge>} />
          <InfoRow label="Klaster" value={getClusterLabel(item.clusterId)} />
          <InfoRow label="Tanggal Dokumen" value={formatDate(item.tanggalDokumen || item.tanggalUnggah)} />
          <InfoRow label="Tanggal Unggah" value={formatDate(item.tanggalUnggah)} />
          <InfoRow label="Pengunggah" value={item.pengunggah} />
          <InfoRow label="Jumlah File" value={item.attachment || item.fileName ? '1 file' : '0 file'} />
        </dl>

        {item.deskripsi ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Keterangan
            </p>
            <p className="mt-1.5 rounded-xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">
              {item.deskripsi}
            </p>
          </div>
        ) : null}

        <AttachmentPanel
          title="Lampiran Dokumen"
          attachment={item.attachment}
          fallbackName={item.fileName}
          fallbackFormat={item.tipe}
          fallbackSize={item.ukuran}
          contextTitle={item.nama}
          fallbackLines={[
            'PORTAL SATU PINTU — UPT PUSKESMAS DASUK',
            '========================================',
            '',
            'SIMULASI UNDUHAN DOKUMEN',
            '',
            `Nama Dokumen   : ${item.nama}`,
            `Nama File      : ${item.attachment?.fileName || item.fileName}`,
            `Kategori       : ${item.kategori}`,
            `Klaster        : ${getClusterLabel(item.clusterId)}`,
            `Pengunggah     : ${item.pengunggah}`,
            `Tanggal Unggah : ${formatDate(item.tanggalUnggah)}`,
            `Ukuran         : ${item.ukuran}`,
            '',
            'Deskripsi:',
            item.deskripsi || '-',
            '',
            'File asli tidak tersedia pada data demo ini.',
            'Tidak ada file yang diambil dari server atau database.',
          ]}
          onDownloaded={() =>
            data.logActivity(
              'Mengunduh dokumen',
              'Arsip Dokumen',
              `Lampiran dokumen ${item.nama} diunduh.`,
            )
          }
        />
      </div>
    </Modal>
  )
}
