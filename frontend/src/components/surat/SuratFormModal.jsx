import { useEffect, useState } from 'react'
import { FilePlus2, Save } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import FileUpload from '../ui/FileUpload'
import { CLUSTERS } from '../../data/clusters'
import { JENIS_SURAT, KATEGORI_SURAT } from '../../utils/status'
import { getFileFormat } from '../../utils/files'
import { todayISO } from '../../utils/format'

function emptyForm(user) {
  return {
    nomor: '',
    judul: '',
    jenisSurat: 'Surat Masuk',
    kategori: 'Undangan',
    asalSurat: user?.name || '',
    tanggal: todayISO(),
    tanggalUnggah: todayISO(),
    clusterId: user?.clusterId || 'K1',
    catatan: '',
  }
}

export default function SuratFormModal({ open, onClose, onSave, initial, user }) {
  const [form, setForm] = useState(emptyForm(user))
  const [attachment, setAttachment] = useState(null)
  const [legacyLampiran, setLegacyLampiran] = useState('')
  const [pendingFile, setPendingFile] = useState(null)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    if (initial) {
      setForm({
        nomor: initial.nomor || '',
        judul: initial.judul || '',
        jenisSurat: initial.jenisSurat || 'Surat Masuk',
        kategori: initial.kategori || 'Undangan',
        asalSurat: initial.asalSurat || initial.pengirim || user?.name || '',
        tanggal: initial.tanggal || todayISO(),
        tanggalUnggah: initial.tanggalUnggah || todayISO(),
        clusterId: initial.clusterId || user?.clusterId || 'K1',
        catatan: initial.catatan || '',
      })
      setAttachment(initial.attachment || null)
      setLegacyLampiran(initial.lampiran || '')
    } else {
      setForm(emptyForm(user))
      setAttachment(null)
      setLegacyLampiran('')
    }
    setPendingFile(null)
    setErrors({})
  }, [open, initial, user])

  const clusterOptions =
    user?.clusterId === 'K1' ? CLUSTERS : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  const existingFile =
    attachment ||
    (legacyLampiran
      ? {
          fileName: legacyLampiran,
          fileFormat: getFileFormat(legacyLampiran),
          fileSizeLabel: initial?.ukuran || '',
        }
      : null)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleFileSelect(file) {
    setPendingFile(file)
    if (errors.file) setErrors((prev) => ({ ...prev, file: undefined }))
  }

  function handleFileRemove() {
    setPendingFile(null)
    setAttachment(null)
    setLegacyLampiran('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.nomor.trim()) nextErrors.nomor = 'Nomor surat wajib diisi.'
    if (!form.judul.trim()) nextErrors.judul = 'Judul surat wajib diisi.'
    if (!form.asalSurat.trim()) nextErrors.asalSurat = 'Asal surat wajib diisi.'
    if (!form.tanggal) nextErrors.tanggal = 'Tanggal surat wajib diisi.'
    if (!form.tanggalUnggah) nextErrors.tanggalUnggah = 'Tanggal unggah wajib diisi.'
    if (!form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (!pendingFile && !attachment && !legacyLampiran) {
      nextErrors.file = 'File surat wajib diunggah.'
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const fileName = pendingFile?.name || attachment?.fileName || legacyLampiran
    onSave({
      ...form,
      nomor: form.nomor.trim(),
      judul: form.judul.trim(),
      asalSurat: form.asalSurat.trim(),
      pengirim: form.asalSurat.trim(),
      catatan: form.catatan.trim(),
      lampiran: fileName,
      attachment,
      pendingFile,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Surat' : 'Tambah Surat Penting'}
      description="File surat disimpan sebagai Blob di IndexedDB browser. Tidak ada unggahan ke server."
      icon={FilePlus2}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="surat-form">
            <Save size={15} />
            {initial ? 'Simpan Perubahan' : 'Simpan sebagai Draft'}
          </Button>
        </>
      }
    >
      <form id="surat-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nomor Surat" htmlFor="surat-nomor" required error={errors.nomor}>
            <input
              id="surat-nomor"
              className="input-base"
              value={form.nomor}
              onChange={(event) => setField('nomor', event.target.value)}
              placeholder="Contoh: 450/012/UPTD-PKM/XII/2026"
            />
          </FormField>
          <FormField label="Jenis Surat" htmlFor="surat-jenis" required>
            <select
              id="surat-jenis"
              className="input-base cursor-pointer"
              value={form.jenisSurat}
              onChange={(event) => setField('jenisSurat', event.target.value)}
            >
              {JENIS_SURAT.map((jenis) => (
                <option key={jenis} value={jenis}>
                  {jenis}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Judul / Perihal Surat" htmlFor="surat-judul" required error={errors.judul}>
          <input
            id="surat-judul"
            className="input-base"
            value={form.judul}
            onChange={(event) => setField('judul', event.target.value)}
            placeholder="Tuliskan judul atau perihal surat"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Kategori" htmlFor="surat-kategori" required>
            <select
              id="surat-kategori"
              className="input-base cursor-pointer"
              value={form.kategori}
              onChange={(event) => setField('kategori', event.target.value)}
            >
              {KATEGORI_SURAT.map((kategori) => (
                <option key={kategori} value={kategori}>
                  {kategori}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Asal Surat" htmlFor="surat-asal" required error={errors.asalSurat}>
            <input
              id="surat-asal"
              className="input-base"
              value={form.asalSurat}
              onChange={(event) => setField('asalSurat', event.target.value)}
              placeholder="Instansi atau unit pengirim surat"
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Tanggal Surat" htmlFor="surat-tanggal" required error={errors.tanggal}>
            <input
              id="surat-tanggal"
              type="date"
              className="input-base"
              value={form.tanggal}
              onChange={(event) => setField('tanggal', event.target.value)}
            />
          </FormField>
          <FormField
            label="Tanggal Unggah"
            htmlFor="surat-tanggal-unggah"
            required
            error={errors.tanggalUnggah}
          >
            <input
              id="surat-tanggal-unggah"
              type="date"
              className="input-base"
              value={form.tanggalUnggah}
              onChange={(event) => setField('tanggalUnggah', event.target.value)}
            />
          </FormField>
          <FormField label="Klaster" htmlFor="surat-cluster" required error={errors.clusterId}>
            <select
              id="surat-cluster"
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

        <FormField label="Keterangan" htmlFor="surat-catatan">
          <textarea
            id="surat-catatan"
            rows={3}
            className="input-base resize-y"
            value={form.catatan}
            onChange={(event) => setField('catatan', event.target.value)}
            placeholder="Keterangan tambahan mengenai surat (opsional)"
          />
        </FormField>

        <FileUpload
          id="surat-file"
          label="Upload File Surat"
          required
          file={pendingFile}
          existing={existingFile}
          onSelect={handleFileSelect}
          onRemove={handleFileRemove}
          error={errors.file}
          hint="Format PDF, DOC, DOCX, JPG, JPEG, atau PNG. Maksimal 10 MB per file."
        />

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[11px] leading-5 text-amber-800">
          Surat baru akan tersimpan sebagai <span className="font-bold">Draft</span>. Gunakan tombol
          ajukan pada detail surat untuk memulai alur pemeriksaan Manajemen/TU. File lampiran hanya
          tersimpan di browser ini sebagai simulasi lokal.
        </div>
      </form>
    </Modal>
  )
}
