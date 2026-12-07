import { useEffect, useMemo, useState } from 'react'
import { Save, UserPlus } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'
import { CLUSTERS } from '../../data/clusters'
import { ROLE_OPTIONS } from '../../data/roles'

const CLUSTER_REQUIRED_ROLES = ['pegawai', 'kepala_klaster']

function emptyForm() {
  return {
    name: '',
    username: '',
    email: '',
    phone: '',
    jabatan: '',
    role: 'pegawai',
    clusterId: '',
    status: 'aktif',
    password: '',
  }
}

export default function UserFormModal({ open, onClose, onSave, initial, users }) {
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!open) return
    setForm(
      initial
        ? {
            name: initial.name || '',
            username: initial.username || '',
            email: initial.email || '',
            phone: initial.phone || '',
            jabatan: initial.jabatan || '',
            role: initial.role || 'pegawai',
            clusterId: initial.clusterId || '',
            status: initial.status || 'aktif',
            password: '',
          }
        : emptyForm(),
    )
    setErrors({})
  }, [open, initial])

  const requiresCluster = useMemo(
    () => CLUSTER_REQUIRED_ROLES.includes(form.role),
    [form.role],
  )

  function setField(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'role' && !CLUSTER_REQUIRED_ROLES.includes(value)) next.clusterId = ''
      return next
    })
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Nama lengkap wajib diisi.'
    if (!form.username.trim()) nextErrors.username = 'Username wajib diisi.'
    if (!/^[a-zA-Z0-9._-]{4,}$/.test(form.username.trim()))
      nextErrors.username = 'Minimal 4 karakter, tanpa spasi.'
    const duplicate = users.some(
      (item) =>
        item.username.toLowerCase() === form.username.trim().toLowerCase() &&
        item.id !== initial?.id,
    )
    if (duplicate) nextErrors.username = 'Username sudah digunakan.'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      nextErrors.email = 'Format email tidak valid.'
    if (!initial && form.password.length < 6) nextErrors.password = 'Minimal 6 karakter.'
    if (initial && form.password && form.password.length < 6)
      nextErrors.password = 'Minimal 6 karakter.'
    if (requiresCluster && !form.clusterId) nextErrors.clusterId = 'Klaster wajib dipilih.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: form.name.trim(),
      username: form.username.trim().toLowerCase(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      jabatan: form.jabatan.trim(),
      role: form.role,
      clusterId: requiresCluster ? form.clusterId : null,
      status: form.status,
    }
    if (form.password) payload.password = form.password
    onSave(payload)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Pengguna' : 'Tambah Pengguna'}
      description="Akun demo disimpan pada localStorage, bukan tabel pengguna backend."
      icon={UserPlus}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="user-form">
            <Save size={15} />
            {initial ? 'Simpan Perubahan' : 'Tambah Pengguna'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nama Lengkap" htmlFor="user-name" required error={errors.name}>
            <input
              id="user-name"
              className="input-base"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="Nama dan gelar"
            />
          </FormField>
          <FormField label="Username" htmlFor="user-username" required error={errors.username}>
            <input
              id="user-username"
              className="input-base"
              value={form.username}
              onChange={(event) => setField('username', event.target.value)}
              placeholder="contoh: pegawai.baru"
              autoComplete="off"
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="user-email" error={errors.email}>
            <input
              id="user-email"
              type="email"
              className="input-base"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
              placeholder="nama@puskesmasdasuk.go.id"
            />
          </FormField>
          <FormField label="Nomor HP" htmlFor="user-phone">
            <input
              id="user-phone"
              className="input-base"
              value={form.phone}
              onChange={(event) => setField('phone', event.target.value)}
              placeholder="08xx-xxxx-xxxx"
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Role" htmlFor="user-role" required>
            <select
              id="user-role"
              className="input-base cursor-pointer"
              value={form.role}
              onChange={(event) => setField('role', event.target.value)}
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role.key} value={role.key}>
                  {role.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label="Klaster"
            htmlFor="user-cluster"
            error={errors.clusterId}
            hint={requiresCluster ? 'Wajib untuk pegawai dan kepala klaster.' : 'Tidak diperlukan untuk role ini.'}
          >
            <select
              id="user-cluster"
              className="input-base cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50"
              value={form.clusterId}
              onChange={(event) => setField('clusterId', event.target.value)}
              disabled={!requiresCluster}
            >
              <option value="">- Lingkup puskesmas -</option>
              {CLUSTERS.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>
                  {cluster.label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Jabatan" htmlFor="user-jabatan">
            <input
              id="user-jabatan"
              className="input-base"
              value={form.jabatan}
              onChange={(event) => setField('jabatan', event.target.value)}
              placeholder="Contoh: Staf Pelayanan"
            />
          </FormField>
          <FormField label="Status Akun" htmlFor="user-status">
            <select
              id="user-status"
              className="input-base cursor-pointer"
              value={form.status}
              onChange={(event) => setField('status', event.target.value)}
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </FormField>
        </div>

        <FormField
          label={initial ? 'Password Baru' : 'Password'}
          htmlFor="user-password"
          required={!initial}
          error={errors.password}
          hint={initial ? 'Kosongkan jika tidak ingin mengubah password.' : 'Minimal 6 karakter. Hanya untuk akun demo.'}
        >
          <input
            id="user-password"
            className="input-base"
            value={form.password}
            onChange={(event) => setField('password', event.target.value)}
            placeholder={initial ? 'Kosongkan jika tetap' : 'Minimal 6 karakter'}
            autoComplete="new-password"
          />
        </FormField>
      </form>
    </Modal>
  )
}
