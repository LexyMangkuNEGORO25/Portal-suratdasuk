import { useEffect, useState } from 'react'
import { FileUp, UploadCloud } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import FileUpload from '../ui/FileUpload'
import { CLUSTERS } from '../../data/clusters'
import { KATEGORI_DOKUMEN } from '../../utils/status'
import { formatFileSize, getFileFormat } from '../../utils/files'
import { todayISO } from '../../utils/format'

function emptyForm(user) {
  return {
    nama: '',
    kategori: 'SOP',
    clusterId: user?.clusterId || 'K1',
    tanggalDokumen: todayISO(),
    tanggalUnggah: todayISO(),
    deskripsi: '',
  }
}

export default function DokumenFormModal({ open, onClose, onSave, user }) {
  const [form, setForm] = useState(emptyForm(user))
  const [pendingFile, setPendingFile] = useState(null)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm(emptyForm(user))
    setPendingFile(null)
    setErrors({})
  }, [open, user])

  const clusterOptions =
    user?.clusterId === 'K1' ? CLUSTERS : CLUSTERS.filter((cluster) => cluster.id === user?.clusterId)

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleFileSelect(file) {
    setPendingFile(file)
    if (!form.nama.trim()) {
      setForm((prev) => ({ ...prev, nama: file.name.replace(/\.[^/.]+$/, '') }))
    }
    setErrors((prev) => ({ ...prev, file: undefined, nama: undefined }))
  }

  function handleFileRemove() {
    setPendingFile(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.nama.trim()) nextErrors.nama = 'Nama dokumen wajib diisi.'
    if (!form.kategori) nextErrors.kategori = 'Kategori wajib dipilih.'
    if (!form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (!form.tanggalDokumen) nextErrors.tanggalDokumen = 'Tanggal dokumen wajib diisi.'
    if (!pendingFile) nextErrors.file = 'File dokumen wajib diunggah.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    onSave({
      ...form,
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim(),
      pengunggah: user.name,
      pendingFile,
      attachment: null,
      fileName: pendingFile.name,
      tipe: getFileFormat(pendingFile.name),
      ukuran: formatFileSize(pendingFile.size),
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Unggah Dokumen Umum"
      description="File disimpan sebagai Blob di IndexedDB browser. Tidak dikirim ke server mana pun."
      icon={FileUp}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="dokumen-form">
            <UploadCloud size={15} />
            Simpan Dokumen
          </Button>
        </>
      }
    >
      <form id="dokumen-form" onSubmit={handleSubmit} className="space-y-4">
        <FileUpload
          id="dokumen-file"
          label="Upload File Dokumen"
          required
          file={pendingFile}
          onSelect={handleFileSelect}
          onRemove={handleFileRemove}
          error={errors.file}
          hint="Format PDF, DOC, DOCX, JPG, JPEG, atau PNG. Maksimal 10 MB per file."
        />

        <FormField label="Nama Dokumen" htmlFor="dokumen-nama" required error={errors.nama}>
          <input
            id="dokumen-nama"
            className="input-base"
            value={form.nama}
            onChange={(event) => setField('nama', event.target.value)}
            placeholder="Contoh: SOP Pelayanan KIA"
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Kategori Dokumen"
            htmlFor="dokumen-kategori"
            required
            error={errors.kategori}
          >
            <select
              id="dokumen-kategori"
              className="input-base cursor-pointer"
              value={form.kategori}
              onChange={(event) => setField('kategori', event.target.value)}
            >
              {KATEGORI_DOKUMEN.map((kategori) => (
                <option key={kategori} value={kategori}>
                  {kategori}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Klaster" htmlFor="dokumen-cluster" required error={errors.clusterId}>
            <select
              id="dokumen-cluster"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Tanggal Dokumen"
            htmlFor="dokumen-tanggal"
            required
            error={errors.tanggalDokumen}
          >
            <input
              id="dokumen-tanggal"
              type="date"
              className="input-base"
              value={form.tanggalDokumen}
              onChange={(event) => setField('tanggalDokumen', event.target.value)}
            />
          </FormField>
          <FormField label="Tanggal Unggah" htmlFor="dokumen-tanggal-unggah">
            <input
              id="dokumen-tanggal-unggah"
              type="date"
              className="input-base"
              value={form.tanggalUnggah}
              onChange={(event) => setField('tanggalUnggah', event.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Keterangan" htmlFor="dokumen-deskripsi">
          <textarea
            id="dokumen-deskripsi"
            rows={3}
            className="input-base resize-y"
            value={form.deskripsi}
            onChange={(event) => setField('deskripsi', event.target.value)}
            placeholder="Jelaskan isi dan peruntukan dokumen..."
          />
        </FormField>

        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-[11px] leading-5 text-sky-800">
          Unggahan masih berupa <span className="font-bold">simulasi lokal</span>. File asli disimpan
          di IndexedDB browser dan hanya dapat dibuka kembali pada perangkat/browser yang sama.
        </div>
      </form>
    </Modal>
  )
}
