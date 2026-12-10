import { useEffect, useState } from 'react'
import { Check, HandCoins, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import StatusBadge from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import useAuth from '../../hooks/useAuth'
import useToast from '../../hooks/useToast'
import { getClusterLabel } from '../../data/clusters'
import { canManageKeuangan } from '../../utils/permissions'
import { formatCurrency, formatDate } from '../../utils/format'

export default function PengajuanDetailModal({ open, item, onClose, onAction }) {
  const { user } = useAuth()
  const toast = useToast()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) setNote('')
  }, [open, item?.id])

  if (!item) return null

  const canDecide = canManageKeuangan(user) && item.status === 'menunggu'

  function act(action) {
    if (action === 'tolak' && !note.trim()) {
      toast.error('Alasan penolakan wajib diisi.')
      return
    }
    onAction?.(action, note.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Permintaan Anggaran"
      description={`${item.clusterId} • ${item.pengaju}`}
      icon={HandCoins}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canDecide ? (
            <>
              <Button variant="danger" onClick={() => act('tolak')}>
                <X size={15} />
                Tolak
              </Button>
              <Button variant="success" onClick={() => act('setujui')}>
                <Check size={15} />
                Setujui
              </Button>
            </>
          ) : null}
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Permintaan Anggaran
              </p>
              <h3 className="mt-1 text-base font-bold leading-6 text-slate-900">{item.keperluan}</h3>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-3 text-xl font-extrabold text-brand-900">{formatCurrency(item.jumlah)}</p>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <InfoRow label="Tanggal" value={formatDate(item.tanggal)} />
          <InfoRow label="Klaster" value={getClusterLabel(item.clusterId)} />
          <InfoRow label="Pengaju" value={item.pengaju} />
          <InfoRow label="Status" value={<StatusBadge status={item.status} />} />
        </dl>

        {item.keterangan ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Keterangan
            </p>
            <p className="mt-1.5 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
              {item.keterangan}
            </p>
          </div>
        ) : null}

        {item.catatan ? (
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Catatan Verifikasi
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{item.catatan}</p>
          </div>
        ) : null}

        {canDecide ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
            <p className="text-xs font-bold text-brand-900">Catatan Bendahara</p>
            <p className="mt-1 text-[11px] leading-5 text-brand-900/60">
              Wajib diisi saat menolak pengajuan. Keputusan hanya tersimpan pada data lokal.
            </p>
            <textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input-base mt-3 resize-y bg-white"
              placeholder="Tuliskan catatan verifikasi..."
            />
          </div>
        ) : null}
      </div>
    </Modal>
  )
}
