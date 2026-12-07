import { useEffect, useState } from 'react'
import { FilePlus2, Save } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import FileUpload from '../ui/FileUpload'
import { CLUSTERS } from '../../data/clusters'
import { todayISO } from '../../utils/format'

export default function LaporanFormModal({ open, onClose, onSave, initial, user }) {
  const [form, setForm] = useState({
    nama: '',
    clusterId: user?.clusterId || 'K1',
    tanggal: todayISO(),
    penanggungJawab: user?.name || '',
    lokasi: '',
    peserta: '',
    ringkasan: '',
  })
  const [attachment, setAttachment] = useState(null)
  const [pendingFile, setPendingFile] = useState(null)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setAttachment(initial?.attachment || null)
    setPendingFile(null)
    setForm(
      initial
        ? {
            nama: initial.nama || '',
            clusterId: initial.clusterId || user?.clusterId || 'K1',
            tanggal: initial.tanggal || todayISO(),
            penanggungJawab: initial.penanggungJawab || user?.name || '',
            lokasi: initial.lokasi || '',
            peserta: String(initial.peserta || ''),
            ringkasan: initial.ringkasan || '',
          }
        : {
            nama: '',
            clusterId: user?.clusterId || 'K1',
            tanggal: todayISO(),
            penanggungJawab: user?.name || '',
            lokasi: '',
            peserta: '',
            ringkasan: '',
          },
    )
    setErrors({})
  }, [open, initial, user])

  const clusterOptions =
    user?.clusterId === 'K1' ? CLUSTERS : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleFileSelect(file) {
    setPendingFile(file)
  }

  function handleFileRemove() {
    setPendingFile(null)
    setAttachment(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.nama.trim()) nextErrors.nama = 'Nama kegiatan wajib diisi.'
    if (!form.tanggal) nextErrors.tanggal = 'Tanggal kegiatan wajib diisi.'
    if (!form.penanggungJawab.trim()) nextErrors.penanggungJawab = 'Penanggung jawab wajib diisi.'
    if (!form.lokasi.trim()) nextErrors.lokasi = 'Lokasi wajib diisi.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    onSave({
      ...form,
      nama: form.nama.trim(),
      penanggungJawab: form.penanggungJawab.trim(),
      lokasi: form.lokasi.trim(),
      peserta: Number(form.peserta) || 0,
      ringkasan: form.ringkasan.trim(),
      attachment,
      pendingFile,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Laporan Kegiatan' : 'Tambah Laporan Kegiatan'}
      description="Laporan dan lampiran disimpan lokal di browser sebagai simulasi. Tidak dikirim ke server."
      icon={FilePlus2}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="laporan-form">
            <Save size={15} />
            {initial ? 'Simpan Perubahan' : 'Simpan Draft Laporan'}
          </Button>
        </>
      }
    >
      <form id="laporan-form" onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Nama Kegiatan" htmlFor="lpr-nama" required error={errors.nama}>
          <input
            id="lpr-nama"
            className="input-base"
            value={form.nama}
            onChange={(event) => setField('nama', event.target.value)}
            placeholder="Contoh: Posyandu Balita Melati"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Klaster" htmlFor="lpr-cluster" required>
            <select
              id="lpr-cluster"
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
          <FormField label="Tanggal Kegiatan" htmlFor="lpr-tanggal" required error={errors.tanggal}>
            <input
              id="lpr-tanggal"
              type="date"
              className="input-base"
              value={form.tanggal}
              onChange={(event) => setField('tanggal', event.target.value)}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Penanggung Jawab"
            htmlFor="lpr-pj"
            required
            error={errors.penanggungJawab}
          >
            <input
              id="lpr-pj"
              className="input-base"
              value={form.penanggungJawab}
              onChange={(event) => setField('penanggungJawab', event.target.value)}
            />
          </FormField>
          <FormField label="Jumlah Peserta" htmlFor="lpr-peserta">
            <input
              id="lpr-peserta"
              type="number"
              min="0"
              className="input-base"
              value={form.peserta}
              onChange={(event) => setField('peserta', event.target.value)}
              placeholder="0"
            />
          </FormField>
        </div>

        <FormField label="Lokasi Kegiatan" htmlFor="lpr-lokasi" required error={errors.lokasi}>
          <input
            id="lpr-lokasi"
            className="input-base"
            value={form.lokasi}
            onChange={(event) => setField('lokasi', event.target.value)}
            placeholder="Contoh: Balai Desa Dasuk Laok"
          />
        </FormField>

        <FormField label="Keterangan / Ringkasan Kegiatan" htmlFor="lpr-ringkasan">
          <textarea
            id="lpr-ringkasan"
            rows={4}
            className="input-base resize-y"
            value={form.ringkasan}
            onChange={(event) => setField('ringkasan', event.target.value)}
            placeholder="Tuliskan ringkasan pelaksanaan, hasil, dan tindak lanjut kegiatan..."
          />
        </FormField>

        <FileUpload
          id="lpr-file"
          label="Upload File Laporan / Lampiran"
          file={pendingFile}
          existing={attachment}
          onSelect={handleFileSelect}
          onRemove={handleFileRemove}
          hint="Opsional. Format PDF, DOC, DOCX, JPG, JPEG, atau PNG. Maksimal 10 MB."
        />

        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-[11px] leading-5 text-sky-800">
          Lampiran laporan masih berupa <span className="font-bold">simulasi lokal</span>. File
          disimpan di IndexedDB browser dan belum dikirim ke API atau database.
        </div>
      </form>
    </Modal>
  )
}
