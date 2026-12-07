import { useEffect, useState } from 'react'
import { ShoppingCart, Send } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import { CLUSTERS } from '../../data/clusters'
import { PRIORITAS_OPTIONS } from '../../utils/status'
import { todayISO } from '../../utils/format'

export default function PengadaanFormModal({ open, onClose, onSave, user, sequence = 1 }) {
  const [form, setForm] = useState({
    kode: '',
    kebutuhan: '',
    clusterId: user?.clusterId || 'K1',
    tanggal: todayISO(),
    estimasi: '',
    prioritas: 'Sedang',
    keterangan: '',
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm({
      kode: `PGD-${new Date().getFullYear()}-${String(sequence).padStart(3, '0')}`,
      kebutuhan: '',
      clusterId: user?.clusterId || 'K1',
      tanggal: todayISO(),
      estimasi: '',
      prioritas: 'Sedang',
      keterangan: '',
    })
    setErrors({})
  }, [open, user, sequence])

  const clusterOptions =
    user?.clusterId === 'K1' ? CLUSTERS : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.kebutuhan.trim()) nextErrors.kebutuhan = 'Nama kebutuhan wajib diisi.'
    if (!form.estimasi || Number(form.estimasi) <= 0) nextErrors.estimasi = 'Estimasi wajib lebih dari 0.'
    if (!form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    onSave({
      ...form,
      kebutuhan: form.kebutuhan.trim(),
      keterangan: form.keterangan.trim(),
      estimasi: Number(form.estimasi),
      pengaju: user.name,
      status: 'diajukan',
      catatan: '',
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Form Pengajuan Pengadaan"
      description="Pengajuan akan masuk ke antrean verifikasi Bendahara."
      icon={ShoppingCart}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="pengadaan-form">
            <Send size={15} />
            Kirim Pengajuan
          </Button>
        </>
      }
    >
      <form id="pengadaan-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[0.8fr_1.2fr]">
          <FormField label="Kode Pengajuan" htmlFor="pgd-kode">
            <input id="pgd-kode" className="input-base bg-slate-50 font-mono" value={form.kode} readOnly />
          </FormField>
          <FormField label="Pengaju" htmlFor="pgd-pengaju">
            <input id="pgd-pengaju" className="input-base bg-slate-50" value={user.name} readOnly />
          </FormField>
        </div>

        <FormField label="Nama Kebutuhan" htmlFor="pgd-kebutuhan" required error={errors.kebutuhan}>
          <input
            id="pgd-kebutuhan"
            className="input-base"
            value={form.kebutuhan}
            onChange={(event) => setField('kebutuhan', event.target.value)}
            placeholder="Contoh: Pengadaan kursi roda"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Klaster" htmlFor="pgd-cluster" required error={errors.clusterId}>
            <select
              id="pgd-cluster"
              className="input-base cursor-pointer disabled:cursor-not-allowed"
              value={form.clusterId}
              onChange={(event) => setField('clusterId', event.target.value)}
              disabled={user?.clusterId !== 'K1'}
            >
              {clusterOptions.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>
                  {cluster.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Prioritas" htmlFor="pgd-prioritas" required>
            <select
              id="pgd-prioritas"
              className="input-base cursor-pointer"
              value={form.prioritas}
              onChange={(event) => setField('prioritas', event.target.value)}
            >
              {PRIORITAS_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tanggal Pengajuan" htmlFor="pgd-tanggal">
            <input
              id="pgd-tanggal"
              type="date"
              className="input-base"
              value={form.tanggal}
              onChange={(event) => setField('tanggal', event.target.value)}
            />
          </FormField>
          <FormField label="Estimasi Biaya (Rp)" htmlFor="pgd-estimasi" required error={errors.estimasi}>
            <input
              id="pgd-estimasi"
              type="number"
              min="0"
              step="1000"
              className="input-base"
              value={form.estimasi}
              onChange={(event) => setField('estimasi', event.target.value)}
              placeholder="0"
            />
          </FormField>
        </div>

        <FormField label="Keterangan Kebutuhan" htmlFor="pgd-keterangan">
          <textarea
            id="pgd-keterangan"
            rows={3}
            className="input-base resize-y"
            value={form.keterangan}
            onChange={(event) => setField('keterangan', event.target.value)}
            placeholder="Jelaskan urgensi, jumlah, dan peruntukan pengadaan..."
          />
        </FormField>
      </form>
    </Modal>
  )
}
