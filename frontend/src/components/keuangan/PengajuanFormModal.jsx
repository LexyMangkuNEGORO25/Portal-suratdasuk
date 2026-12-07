import { useEffect, useState } from 'react'
import { HandCoins, Send } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import { CLUSTERS } from '../../data/clusters'
import { todayISO } from '../../utils/format'

export default function PengajuanFormModal({ open, onClose, onSave, user }) {
  const [form, setForm] = useState({
    tanggal: todayISO(),
    keperluan: '',
    clusterId: user?.clusterId || 'K1',
    jumlah: '',
    keterangan: '',
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm({
      tanggal: todayISO(),
      keperluan: '',
      clusterId: user?.clusterId || 'K1',
      jumlah: '',
      keterangan: '',
    })
    setErrors({})
  }, [open, user])

  const clusterOptions =
    user?.role === 'bendahara'
      ? CLUSTERS
      : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.keperluan.trim()) nextErrors.keperluan = 'Keperluan wajib diisi.'
    if (!form.jumlah || Number(form.jumlah) <= 0) nextErrors.jumlah = 'Jumlah harus lebih dari 0.'
    if (!form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    onSave({
      tanggal: form.tanggal,
      keperluan: form.keperluan.trim(),
      clusterId: form.clusterId,
      jumlah: Number(form.jumlah),
      keterangan: form.keterangan.trim(),
      pengaju: user.name,
      status: 'menunggu',
      catatan: '',
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajukan Permintaan Anggaran"
      description="Permintaan akan masuk ke antrean verifikasi Bendahara."
      icon={HandCoins}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="pengajuan-anggaran-form">
            <Send size={15} />
            Kirim Permintaan
          </Button>
        </>
      }
    >
      <form id="pengajuan-anggaran-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Keperluan / Nama Kegiatan" htmlFor="pja-keperluan" required error={errors.keperluan}>
          <input
            id="pja-keperluan"
            className="input-base"
            value={form.keperluan}
            onChange={(event) => setField('keperluan', event.target.value)}
            placeholder="Contoh: Tambahan stok obat hipertensi"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Klaster" htmlFor="pja-cluster" required error={errors.clusterId}>
            <select
              id="pja-cluster"
              className="input-base cursor-pointer disabled:cursor-not-allowed"
              value={form.clusterId}
              onChange={(event) => setField('clusterId', event.target.value)}
              disabled={user?.role !== 'bendahara' && user?.clusterId !== 'K1'}
            >
              {clusterOptions.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>
                  {cluster.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Jumlah Diajukan (Rp)" htmlFor="pja-jumlah" required error={errors.jumlah}>
            <input
              id="pja-jumlah"
              type="number"
              min="0"
              step="1000"
              className="input-base"
              value={form.jumlah}
              onChange={(event) => setField('jumlah', event.target.value)}
              placeholder="0"
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tanggal Pengajuan" htmlFor="pja-tanggal">
            <input
              id="pja-tanggal"
              type="date"
              className="input-base"
              value={form.tanggal}
              onChange={(event) => setField('tanggal', event.target.value)}
            />
          </FormField>
          <FormField label="Pengaju" htmlFor="pja-pengaju">
            <input id="pja-pengaju" className="input-base bg-slate-50" value={user.name} readOnly />
          </FormField>
        </div>

        <FormField label="Keterangan" htmlFor="pja-keterangan">
          <textarea
            id="pja-keterangan"
            rows={3}
            className="input-base resize-y"
            value={form.keterangan}
            onChange={(event) => setField('keterangan', event.target.value)}
            placeholder="Jelaskan kebutuhan dan dasar pengajuan..."
          />
        </FormField>
      </form>
    </Modal>
  )
}
