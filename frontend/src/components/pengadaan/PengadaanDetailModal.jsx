import { useEffect, useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Circle, Clock3, ShoppingCart, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import StatusBadge, { Badge } from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import useAuth from '../../hooks/useAuth'
import useToast from '../../hooks/useToast'
import { getClusterLabel } from '../../data/clusters'
import { canApprovePengadaan, canVerifyPengadaan } from '../../utils/permissions'
import { formatCurrency, formatDate } from '../../utils/format'
import { pengadaanTimeline } from '../../utils/dashboard'

const ICONS = {
  done: CheckCircle2,
  active: Clock3,
  revision: AlertTriangle,
  waiting: Circle,
}

const COLORS = {
  done: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  active: 'border-amber-200 bg-amber-50 text-amber-600',
  revision: 'border-rose-200 bg-rose-50 text-rose-600',
  waiting: 'border-slate-200 bg-slate-50 text-slate-400',
}

export default function PengadaanDetailModal({ open, item, onClose, onAction }) {
  const { user } = useAuth()
  const toast = useToast()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) setNote('')
  }, [open, item?.id])

  if (!item) return null

  const canVerify = canVerifyPengadaan(user) && item.status === 'diajukan'
  const canApprove = canApprovePengadaan(user) && item.status === 'diverifikasi'
  const hasAction = canVerify || canApprove
  const timeline = pengadaanTimeline(item)

  function act(action) {
    if (action === 'reject' && !note.trim()) {
      toast.error('Catatan penolakan wajib diisi.')
      return
    }
    onAction?.(action, note.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Pengajuan Pengadaan"
      description={item.kode}
      icon={ShoppingCart}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canVerify ? (
            <>
              <Button variant="danger" onClick={() => act('reject')}>
                <X size={15} />
                Tolak
              </Button>
              <Button variant="success" onClick={() => act('verify')}>
                <Check size={15} />
                Verifikasi
              </Button>
            </>
          ) : null}
          {canApprove ? (
            <>
              <Button variant="danger" onClick={() => act('reject')}>
                <X size={15} />
                Tolak
              </Button>
              <Button variant="success" onClick={() => act('approve')}>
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
                {getClusterLabel(item.clusterId)}
              </p>
              <h3 className="mt-1 text-base font-bold leading-6 text-slate-900">{item.kebutuhan}</h3>
              <p className="mt-1 text-[11px] text-slate-500">
                Diajukan oleh {item.pengaju} • {formatDate(item.tanggal)}
              </p>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-xl font-extrabold text-brand-900">{formatCurrency(item.estimasi)}</p>
            <Badge tone={item.prioritas === 'Tinggi' ? 'red' : item.prioritas === 'Sedang' ? 'amber' : 'slate'}>
              Prioritas {item.prioritas}
            </Badge>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <InfoRow label="Kode Pengajuan" value={item.kode} />
          <InfoRow label="Klaster" value={getClusterLabel(item.clusterId)} />
          <InfoRow label="Pengaju" value={item.pengaju} />
          <InfoRow label="Tanggal" value={formatDate(item.tanggal)} />
        </dl>

        {item.keterangan ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Keterangan Kebutuhan
            </p>
            <p className="mt-1.5 rounded-xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">
              {item.keterangan}
            </p>
          </div>
        ) : null}

        <section>
          <h4 className="text-sm font-bold text-slate-900">Posisi Pengajuan</h4>
          <div className="mt-3 space-y-0">
            {timeline.map((step, index) => {
              const Icon = ICONS[step.state] || Circle
              return (
                <div key={step.title} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < timeline.length - 1 ? (
                    <span className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px bg-slate-200" />
                  ) : null}
                  <span className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border ${COLORS[step.state]}`}>
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700">{step.title}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{step.description}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {item.catatan ? (
          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Catatan Verifikasi
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{item.catatan}</p>
          </div>
        ) : null}

        {hasAction ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
            <p className="text-xs font-bold text-brand-900">
              {canVerify ? 'Catatan Verifikasi Bendahara' : 'Catatan Keputusan Kepala Puskesmas'}
            </p>
            <p className="mt-1 text-[11px] leading-5 text-brand-900/60">
              Wajib diisi saat menolak pengajuan. Keputusan hanya tersimpan pada data lokal.
            </p>
            <textarea
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="input-base mt-3 resize-y bg-white"
              placeholder="Tuliskan catatan..."
            />
          </div>
        ) : null}

        <p className="text-center text-[10px] text-slate-400">
          Status pengajuan pada aplikasi tidak menggantikan proses pengadaan resmi.
        </p>
      </div>
    </Modal>
  )
}
