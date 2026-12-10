import { useEffect, useState } from 'react'
import { ReceiptText, Save } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import { CLUSTERS } from '../../data/clusters'
import { KATEGORI_TRANSAKSI } from '../../utils/status'
import { todayISO } from '../../utils/format'

function emptyForm() {
  return {
    tanggal: todayISO(),
    uraian: '',
    kategori: 'Belanja Obat',
    clusterId: 'K1',
    jumlah: '',
    status: 'dicairkan',
    metode: 'Transfer',
    bukti: '',
  }
}

export default function TransaksiFormModal({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm(
      initial
        ? {
            tanggal: initial.tanggal || todayISO(),
            uraian: initial.uraian || '',
            kategori: initial.kategori || 'Belanja Obat',
            clusterId: initial.clusterId || 'K1',
            jumlah: String(initial.jumlah || ''),
            status: initial.status || 'dicairkan',
            metode: initial.metode || 'Transfer',
            bukti: initial.bukti || '',
          }
        : emptyForm(),
    )
    setErrors({})
  }, [open, initial])

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.tanggal) nextErrors.tanggal = 'Tanggal transaksi wajib diisi.'
    if (!form.uraian.trim()) nextErrors.uraian = 'Uraian transaksi wajib diisi.'
    if (!form.jumlah || Number(form.jumlah) <= 0) nextErrors.jumlah = 'Jumlah harus lebih dari 0.'
    if (!form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    onSave({
      ...form,
      uraian: form.uraian.trim(),
      jumlah: Number(form.jumlah),
      bukti: form.bukti.trim() || 'Bukti-Belum-Diunggah.pdf',
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Transaksi' : 'Catat Transaksi'}
      description="Transaksi hanya tersimpan pada data lokal browser."
      icon={ReceiptText}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="transaksi-form">
            <Save size={15} />
            Simpan Transaksi
          </Button>
        </>
      }
    >
      <form id="transaksi-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tanggal Transaksi" htmlFor="trx-tanggal" required error={errors.tanggal}>
            <input
              id="trx-tanggal"
              type="date"
              className="input-base"
              value={form.tanggal}
              onChange={(event) => setField('tanggal', event.target.value)}
            />
          </FormField>
          <FormField label="Kategori" htmlFor="trx-kategori" required>
            <select
              id="trx-kategori"
              className="input-base cursor-pointer"
              value={form.kategori}
              onChange={(event) => setField('kategori', event.target.value)}
            >
              {KATEGORI_TRANSAKSI.map((kategori) => (
                <option key={kategori} value={kategori}>
                  {kategori}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Uraian Transaksi" htmlFor="trx-uraian" required error={errors.uraian}>
          <input
            id="trx-uraian"
            className="input-base"
            value={form.uraian}
            onChange={(event) => setField('uraian', event.target.value)}
            placeholder="Contoh: Belanja obat dan BMHP triwulan IV"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Klaster" htmlFor="trx-cluster" required error={errors.clusterId}>
            <select
              id="trx-cluster"
              className="input-base cursor-pointer"
              value={form.clusterId}
              onChange={(event) => setField('clusterId', event.target.value)}
            >
              {CLUSTERS.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>
                  {cluster.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Jumlah (Rp)" htmlFor="trx-jumlah" required error={errors.jumlah}>
            <input
              id="trx-jumlah"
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

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Metode" htmlFor="trx-metode">
            <select
              id="trx-metode"
              className="input-base cursor-pointer"
              value={form.metode}
              onChange={(event) => setField('metode', event.target.value)}
            >
              <option value="Transfer">Transfer</option>
              <option value="Tunai">Tunai</option>
            </select>
          </FormField>
          <FormField label="Status" htmlFor="trx-status">
            <select
              id="trx-status"
              className="input-base cursor-pointer"
              value={form.status}
              onChange={(event) => setField('status', event.target.value)}
            >
              <option value="dicairkan">Dicairkan</option>
              <option value="menunggu">Menunggu Pencairan</option>
            </select>
          </FormField>
          <FormField label="Nama Bukti" htmlFor="trx-bukti" hint="Nama file simulasi.">
            <input
              id="trx-bukti"
              className="input-base"
              value={form.bukti}
              onChange={(event) => setField('bukti', event.target.value)}
              placeholder="SP2D.pdf"
            />
          </FormField>
        </div>
      </form>
    </Modal>
  )
}
