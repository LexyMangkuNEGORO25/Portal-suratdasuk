import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  FileStack,
  Pencil,
  RotateCcw,
  Send,
} from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import StatusBadge from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import AttachmentPanel from '../ui/AttachmentPanel'
import useAuth from '../../hooks/useAuth'
import useData from '../../hooks/useData'
import useToast from '../../hooks/useToast'
import { getClusterLabel } from '../../data/clusters'
import { canVerifyLaporan } from '../../utils/permissions'
import { formatDate, formatNumber } from '../../utils/format'

const LAPORAN_STEPS = [
  { key: 'draft', title: 'Draft laporan', description: 'Laporan sedang disusun oleh klaster.' },
  { key: 'menunggu_verifikasi', title: 'Verifikasi Manajemen/TU', description: 'Kelengkapan laporan diperiksa oleh K1.' },
  { key: 'disetujui', title: 'Laporan disetujui', description: 'Laporan diterima dan diarsipkan.' },
]

function stepState(stepKey, status) {
  if (status === 'revisi') {
    if (stepKey === 'draft') return 'revision'
    if (stepKey === 'menunggu_verifikasi') return 'revision'
    return 'waiting'
  }
  if (status === 'disetujui') return 'done'
  if (status === 'menunggu_verifikasi') {
    return stepKey === 'draft' ? 'done' : stepKey === 'menunggu_verifikasi' ? 'active' : 'waiting'
  }
  return stepKey === 'draft' ? 'active' : 'waiting'
}

const STATE_ICON = { done: CheckCircle2, active: Clock3, revision: AlertTriangle, waiting: Circle }
const STATE_STYLE = {
  done: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  active: 'border-amber-200 bg-amber-50 text-amber-600',
  revision: 'border-rose-200 bg-rose-50 text-rose-600',
  waiting: 'border-slate-200 bg-slate-50 text-slate-400',
}

export default function LaporanDetailModal({ open, item, onClose, onEdit, onAction }) {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) setNote('')
  }, [open, item?.id])

  if (!item) return null

  const canEdit =
    user.role === 'kepala_klaster' &&
    (user.clusterId === 'K1' || item.clusterId === user.clusterId) &&
    ['draft', 'revisi'].includes(item.status)
  const canSubmit = canEdit
  const canVerify = canVerifyLaporan(user) && item.status === 'menunggu_verifikasi'

  function trigger(action) {
    if (action === 'revision' && !note.trim()) {
      toast.error('Catatan revisi wajib diisi.')
      return
    }
    onAction?.(action, note.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Laporan Kegiatan"
      description={getClusterLabel(item.clusterId)}
      icon={FileStack}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canEdit ? (
            <Button variant="secondary" onClick={() => onEdit(item)}>
              <Pencil size={15} />
              Edit
            </Button>
          ) : null}
          {canSubmit ? (
            <Button onClick={() => trigger('submit')}>
              {item.status === 'revisi' ? <RotateCcw size={15} /> : <Send size={15} />}
              {item.status === 'revisi' ? 'Kirim Ulang' : 'Kirim Verifikasi'}
            </Button>
          ) : null}
          {canVerify ? (
            <>
              <Button variant="secondary" onClick={() => trigger('revision')}>
                <AlertTriangle size={15} />
                Minta Revisi
              </Button>
              <Button variant="success" onClick={() => trigger('verify')}>
                <Check size={15} />
                Verifikasi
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
                {formatDate(item.tanggal)} • {item.lokasi}
              </p>
              <h3 className="mt-1 text-base font-bold leading-6 text-slate-900">{item.nama}</h3>
              <p className="mt-1 text-[11px] text-slate-500">Penanggung jawab: {item.penanggungJawab}</p>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-3 text-xs font-semibold text-brand-800">
            {formatNumber(item.peserta)} peserta
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <InfoRow label="Tanggal" value={formatDate(item.tanggal)} />
          <InfoRow label="Klaster" value={getClusterLabel(item.clusterId)} />
          <InfoRow label="Lokasi" value={item.lokasi} />
          <InfoRow label="Peserta" value={`${formatNumber(item.peserta)} orang`} />
          <InfoRow label="Penanggung Jawab" value={item.penanggungJawab} />
          <InfoRow label="Status" value={<StatusBadge status={item.status} />} />
        </dl>

        {item.ringkasan ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Keterangan / Ringkasan Kegiatan
            </p>
            <p className="mt-1.5 rounded-xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">
              {item.ringkasan}
            </p>
          </div>
        ) : null}

        <AttachmentPanel
          title="Lampiran Laporan"
          attachment={item.attachment}
          contextTitle={`${item.nama} — ${formatDate(item.tanggal)}`}
          fallbackLines={[
            'PORTAL SATU PINTU — UPT PUSKESMAS DASUK',
            '========================================',
            '',
            'SIMULASI UNDUHAN LAPORAN KEGIATAN',
            '',
            `Nama Kegiatan : ${item.nama}`,
            `Klaster       : ${getClusterLabel(item.clusterId)}`,
            `Tanggal       : ${formatDate(item.tanggal)}`,
            `Penanggung Jawab : ${item.penanggungJawab}`,
            `Nama File     : ${item.attachment?.fileName || '-'}`,
            '',
            'File asli tidak tersedia pada data demo ini.',
            'Tidak ada file yang diambil dari server atau database.',
          ]}
          onDownloaded={() =>
            data.logActivity(
              'Mengunduh laporan kegiatan',
              'Laporan Kegiatan',
              `Lampiran laporan ${item.nama} diunduh.`,
            )
          }
        />

        <section>
          <h4 className="text-sm font-bold text-slate-900">Alur Verifikasi Laporan</h4>
          <div className="mt-3 space-y-0">
            {LAPORAN_STEPS.map((step, index) => {
              const state = stepState(step.key, item.status)
              const Icon = STATE_ICON[state]
              return (
                <div key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < LAPORAN_STEPS.length - 1 ? (
                    <span className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px bg-slate-200" />
                  ) : null}
                  <span className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border ${STATE_STYLE[state]}`}>
                    <Icon size={14} />
                  </span>
                  <div>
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

        {canSubmit || canVerify ? (
          <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
            <p className="text-xs font-bold text-brand-900">Catatan Tindakan</p>
            <p className="mt-1 text-[11px] leading-5 text-brand-900/60">
              Wajib diisi saat meminta revisi. Data hanya tersimpan pada prototype.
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
      </div>
    </Modal>
  )
}
