import { useEffect, useState } from 'react'
import { PackagePlus, Save } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import { CLUSTERS } from '../../data/clusters'
import { KATEGORI_INVENTARIS, KONDISI_OPTIONS } from '../../utils/status'
import { todayISO } from '../../utils/format'

function emptyForm(user) {
  return {
    kode: `INV-${new Date().getFullYear()}-`,
    nama: '',
    kategori: 'Alat Kesehatan',
    jumlah: 1,
    satuan: 'unit',
    kondisi: 'baik',
    lokasi: '',
    clusterId: user?.clusterId || 'K1',
    tanggalPengadaan: todayISO(),
  }
}

export default function InventarisFormModal({ open, onClose, onSave, initial, user }) {
  const [form, setForm] = useState(emptyForm(user))
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm(
      initial
        ? {
            kode: initial.kode || '',
            nama: initial.nama || '',
            kategori: initial.kategori || 'Alat Kesehatan',
            jumlah: initial.jumlah || 1,
            satuan: initial.satuan || 'unit',
            kondisi: initial.kondisi || 'baik',
            lokasi: initial.lokasi || '',
            clusterId: initial.clusterId || user?.clusterId || 'K1',
            tanggalPengadaan: initial.tanggalPengadaan || todayISO(),
          }
        : emptyForm(user),
    )
    setErrors({})
  }, [open, initial, user])

  const clusterOptions =
    user?.clusterId === 'K1' ? CLUSTERS : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.kode.trim()) nextErrors.kode = 'Kode inventaris wajib diisi.'
    if (!form.nama.trim()) nextErrors.nama = 'Nama barang wajib diisi.'
    if (!form.jumlah || Number(form.jumlah) <= 0) nextErrors.jumlah = 'Jumlah minimal 1.'
    if (!form.lokasi.trim()) nextErrors.lokasi = 'Lokasi wajib diisi.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    onSave({
      ...form,
      kode: form.kode.trim(),
      nama: form.nama.trim(),
      jumlah: Number(form.jumlah),
      satuan: form.satuan.trim() || 'unit',
      lokasi: form.lokasi.trim(),
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Barang Inventaris' : 'Tambah Barang Inventaris'}
      description="Data inventaris disimpan sementara pada penyimpanan browser."
      icon={PackagePlus}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="inventaris-form">
            <Save size={15} />
            Simpan Barang
          </Button>
        </>
      }
    >
      <form id="inventaris-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Kode Inventaris" htmlFor="inv-kode" required error={errors.kode}>
            <input
              id="inv-kode"
              className="input-base font-mono"
              value={form.kode}
              onChange={(event) => setField('kode', event.target.value)}
              placeholder="INV-2026-001"
            />
          </FormField>
          <FormField label="Kategori" htmlFor="inv-kategori" required>
            <select
              id="inv-kategori"
              className="input-base cursor-pointer"
              value={form.kategori}
              onChange={(event) => setField('kategori', event.target.value)}
            >
              {KATEGORI_INVENTARIS.map((kategori) => (
                <option key={kategori} value={kategori}>
                  {kategori}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Nama Barang" htmlFor="inv-nama" required error={errors.nama}>
          <input
            id="inv-nama"
            className="input-base"
            value={form.nama}
            onChange={(event) => setField('nama', event.target.value)}
            placeholder="Contoh: Tensimeter Digital"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Jumlah" htmlFor="inv-jumlah" required error={errors.jumlah}>
            <input
              id="inv-jumlah"
              type="number"
              min="1"
              className="input-base"
              value={form.jumlah}
              onChange={(event) => setField('jumlah', event.target.value)}
            />
          </FormField>
          <FormField label="Satuan" htmlFor="inv-satuan">
            <input
              id="inv-satuan"
              className="input-base"
              value={form.satuan}
              onChange={(event) => setField('satuan', event.target.value)}
              placeholder="unit"
            />
          </FormField>
          <FormField label="Kondisi" htmlFor="inv-kondisi" required>
            <select
              id="inv-kondisi"
              className="input-base cursor-pointer"
              value={form.kondisi}
              onChange={(event) => setField('kondisi', event.target.value)}
            >
              {KONDISI_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Lokasi Penyimpanan" htmlFor="inv-lokasi" required error={errors.lokasi}>
            <input
              id="inv-lokasi"
              className="input-base"
              value={form.lokasi}
              onChange={(event) => setField('lokasi', event.target.value)}
              placeholder="Contoh: Ruang Poli Umum"
            />
          </FormField>
          <FormField label="Klaster" htmlFor="inv-cluster" required>
            <select
              id="inv-cluster"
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
        </div>

        <FormField label="Tanggal Pengadaan" htmlFor="inv-tanggal">
          <input
            id="inv-tanggal"
            type="date"
            className="input-base"
            value={form.tanggalPengadaan}
            onChange={(event) => setField('tanggalPengadaan', event.target.value)}
          />
        </FormField>
      </form>
    </Modal>
  )
}
