import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  FileText,
  Info,
  Pencil,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import StatusBadge from '../ui/Badge'
import InfoRow from '../ui/InfoRow'
import AttachmentPanel from '../ui/AttachmentPanel'
import ApprovalStepper from './ApprovalStepper'
import useAuth from '../../hooks/useAuth'
import useToast from '../../hooks/useToast'
import { getClusterLabel } from '../../data/clusters'
import { getRoleLabel } from '../../data/roles'
import {
  canApproveSurat,
  canEditSurat,
  canSubmitSurat,
  canVerifySurat,
} from '../../utils/permissions'
import { formatDate, formatDateTime } from '../../utils/format'

export default function SuratDetailModal({ open, surat, onClose, onEdit, onAction }) {
  const { user } = useAuth()
  const toast = useToast()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) setNote('')
  }, [open, surat?.id])

  if (!surat) return null

  const canSubmit = canSubmitSurat(user, surat)
  const canVerify = canVerifySurat(user) && surat.status === 'menunggu_tu'
  const canApprove = canApproveSurat(user) && surat.status === 'menunggu_kepala'
  const canEdit =
    canEditSurat(user, surat) &&
    ['draft', 'revisi'].includes(surat.status) &&
    Boolean(onEdit)
  const hasAction = canSubmit || canVerify || canApprove
  const notes = surat.riwayat ? [...surat.riwayat].reverse() : []
  const lastRevision = notes.find((item) => item.status === 'revisi')

  function trigger(action) {
    if (action === 'revision' && !note.trim()) {
      toast.error('Catatan revisi wajib diisi agar dapat ditindaklanjuti.')
      return
    }
    onAction?.(action, note.trim())
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detail Surat Penting"
      description={surat.nomor}
      icon={FileText}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          {canEdit ? (
            <Button variant="secondary" onClick={() => onEdit(surat)}>
              <Pencil size={15} />
              Edit
            </Button>
          ) : null}
          {canSubmit ? (
            <Button onClick={() => trigger('submit')}>
              {surat.status === 'revisi' ? <RotateCcw size={15} /> : <Send size={15} />}
              {surat.status === 'revisi' ? 'Kirim Ulang' : 'Ajukan ke Manajemen/TU'}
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
                Periksa & Teruskan
              </Button>
            </>
          ) : null}
          {canApprove ? (
            <>
              <Button variant="secondary" onClick={() => trigger('revision')}>
                <AlertTriangle size={15} />
                Minta Revisi
              </Button>
              <Button variant="success" onClick={() => trigger('approve')}>
                <ShieldCheck size={15} />
                Setujui Surat
              </Button>
            </>
          ) : null}
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {surat.kategori} • {getClusterLabel(surat.clusterId)}
              </p>
              <h3 className="mt-1 text-base font-bold leading-6 text-slate-900">{surat.judul}</h3>
            </div>
            <StatusBadge status={surat.status} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3">
          <InfoRow label="Nomor Surat" value={surat.nomor} />
          <InfoRow label="Jenis Surat" value={surat.jenisSurat} />
          <InfoRow label="Tanggal Surat" value={formatDate(surat.tanggal)} />
          <InfoRow label="Tanggal Unggah" value={formatDate(surat.tanggalUnggah)} />
          <InfoRow label="Kategori" value={surat.kategori} />
          <InfoRow label="Klaster" value={getClusterLabel(surat.clusterId)} />
          <InfoRow label="Asal Surat" value={surat.asalSurat || surat.pengirim} />
          <InfoRow label="Status" value={<StatusBadge status={surat.status} />} />
        </dl>

        <AttachmentPanel
          title="Lampiran Surat"
          attachment={surat.attachment}
          fallbackName={surat.lampiran}
          contextTitle={`${surat.judul} (${surat.nomor})`}
          fallbackLines={[
            'PORTAL SATU PINTU — UPT PUSKESMAS DASUK',
            '========================================',
            '',
            'SIMULASI UNDUHAN LAMPIRAN SURAT',
            '',
            `Nomor Surat   : ${surat.nomor}`,
            `Judul Surat   : ${surat.judul}`,
            `Asal Surat    : ${surat.asalSurat || surat.pengirim || '-'}`,
            `Klaster       : ${getClusterLabel(surat.clusterId)}`,
            `Nama File     : ${surat.attachment?.fileName || surat.lampiran}`,
            '',
            'File asli tidak tersedia pada data demo ini.',
            'Tidak ada file yang diambil dari server atau database.',
          ]}
        />

        {surat.catatan ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Catatan
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{surat.catatan}</p>
          </div>
        ) : null}

        {surat.status === 'revisi' && lastRevision ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p>
              <span className="font-bold">Perlu revisi:</span> {lastRevision.note} —{' '}
              {lastRevision.actor} ({lastRevision.role}), {formatDateTime(lastRevision.at)}.
            </p>
          </div>
        ) : null}

        <section className="rounded-2xl border border-slate-200 p-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Alur Persetujuan</h4>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Posisi surat dalam alur Kepala Klaster → Manajemen/TU → Kepala Puskesmas.
              </p>
            </div>
            <StatusBadge status={surat.status} />
          </div>
          <ApprovalStepper surat={surat} />
        </section>

        {hasAction ? (
          <section className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-brand-900">
              <Info size={14} /> Tindakan selanjutnya
            </p>
            <p className="mt-1 text-[11px] leading-5 text-brand-900/60">
              Catatan wajib diisi apabila surat dikembalikan untuk revisi. Perubahan status hanya
              tersimpan pada data demo di browser.
            </p>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              className="input-base mt-3 resize-y bg-white"
              placeholder={
                canSubmit
                  ? 'Catatan pengajuan (opsional)'
                  : 'Tuliskan catatan pemeriksaan atau alasan revisi...'
              }
            />
          </section>
        ) : null}

        <section>
          <h4 className="text-sm font-bold text-slate-900">Riwayat Proses</h4>
          <div className="mt-3 space-y-3">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada riwayat proses.</p>
            ) : (
              notes.map((item, index) => (
                <div
                  key={`${item.status}-${item.at}-${index}`}
                  className="flex gap-3 rounded-xl border border-slate-100 bg-white p-3"
                >
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.status} className="!px-2 !py-0.5 !text-[10px]" />
                      <span className="text-[11px] text-slate-400">{formatDateTime(item.at)}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      {item.actor} <span className="font-normal text-slate-400">• {item.role}</span>
                    </p>
                    {item.note ? (
                      <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{item.note}</p>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <p className="text-center text-[10px] text-slate-400">
          Diproses oleh {getRoleLabel(user.role)} • Data simulasi frontend
        </p>
      </div>
    </Modal>
  )
}
