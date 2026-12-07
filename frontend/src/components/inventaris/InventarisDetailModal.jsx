import { Boxes, Pencil } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import StatusBadge, { Badge } from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import { getClusterLabel } from '../../data/clusters'
import { formatDate, formatNumber } from '../../utils/format'

export default function InventarisDetailModal({ open, item, onClose, onEdit, canEdit }) {
  if (!item) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Inventaris"
      description={item.kode}
      icon={Boxes}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canEdit ? (
            <Button onClick={() => onEdit(item)}>
              <Pencil size={15} />
              Edit Barang
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                {item.kategori}
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900">{item.nama}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {formatNumber(item.jumlah)} {item.satuan} • {item.lokasi}
              </p>
            </div>
            <StatusBadge status={item.kondisi} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <InfoRow label="Kode Inventaris" value={item.kode} />
          <InfoRow label="Kategori" value={<Badge tone="slate">{item.kategori}</Badge>} />
          <InfoRow label="Jumlah" value={`${formatNumber(item.jumlah)} ${item.satuan}`} />
          <InfoRow label="Kondisi" value={<StatusBadge status={item.kondisi} />} />
          <InfoRow label="Lokasi" value={item.lokasi} />
          <InfoRow label="Klaster" value={getClusterLabel(item.clusterId)} />
          <InfoRow label="Tanggal Pengadaan" value={formatDate(item.tanggalPengadaan)} />
          <InfoRow label="Status Data" value={<Badge tone="green">Tersimpan lokal</Badge>} />
        </dl>

        <p className="rounded-xl bg-slate-50 px-4 py-3 text-[10px] leading-5 text-slate-400">
          Data inventaris pada prototype ini hanya tersimpan di browser dan tidak mewakili catatan
          aset resmi puskesmas.
        </p>
      </div>
    </Modal>
  )
}
