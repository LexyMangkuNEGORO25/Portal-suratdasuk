import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Loader2, RefreshCw, Save, UserPlus } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import FormField from '../ui/FormField'

const CLUSTER_REQUIRED_ROLES = ['pegawai', 'kepala_klaster']
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SERVER_FIELD_MAP = {
  name: 'name',
  email: 'email',
  password: 'password',
  role_id: 'roleId',
  cluster_id: 'clusterId',
  is_active: 'status',
}

function emptyForm(initial = null) {
  return {
    name: initial?.name || '',
    email: initial?.email || '',
    password: '',
    confirmPassword: '',
    roleId: initial?.roleId != null ? String(initial.roleId) : '',
    clusterId: initial?.clusterId != null ? String(initial.clusterId) : '',
    status: initial?.isActive === false ? 'nonaktif' : 'aktif',
  }
}

function mapServerErrors(errors) {
  if (!errors || typeof errors !== 'object') return {}

  const mapped = {}
  for (const [key, value] of Object.entries(errors)) {
    const field = SERVER_FIELD_MAP[key] || key
    const message = Array.isArray(value) ? value[0] : value
    if (message) mapped[field] = String(message)
  }

  return mapped
}

export default function UserFormModal({
  open,
  mode = 'create',
  initial = null,
  onClose,
  onSubmit,
  roleOptions = [],
  clusterOptions = [],
  mastersLoading = false,
  mastersError = '',
  onReloadMasters,
}) {
  const isEdit = mode === 'edit'
  const formId = isEdit ? 'user-edit-form' : 'user-add-form'

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(emptyForm(initial))
    setErrors({})
    setFormError('')
    setSubmitting(false)
  }, [open, initial, mode])

  const selectedRole = useMemo(
    () => roleOptions.find((role) => String(role.id) === String(form.roleId)) || null,
    [roleOptions, form.roleId],
  )

  const requiresCluster = selectedRole
    ? CLUSTER_REQUIRED_ROLES.includes(selectedRole.name)
    : false

  const formDisabled = submitting || mastersLoading || Boolean(mastersError)

  function setField(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value }

      if (key === 'roleId') {
        const nextRole = roleOptions.find((role) => String(role.id) === String(value))
        if (!nextRole || !CLUSTER_REQUIRED_ROLES.includes(nextRole.name)) {
          next.clusterId = ''
        }
      }

      return next
    })

    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    if (formError) setFormError('')
  }

  function validate() {
    const nextErrors = {}

    if (!form.name.trim()) nextErrors.name = 'Nama lengkap wajib diisi.'

    if (!form.email.trim()) {
      nextErrors.email = 'Email wajib diisi.'
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Format email tidak valid.'
    }

    if (isEdit) {
      if (form.password) {
        if (form.password.length < 8) {
          nextErrors.password = 'Password baru minimal 8 karakter.'
        }
        if (!form.confirmPassword) {
          nextErrors.confirmPassword = 'Konfirmasi password baru wajib diisi.'
        } else if (form.confirmPassword !== form.password) {
          nextErrors.confirmPassword = 'Konfirmasi password tidak sama dengan password baru.'
        }
      } else if (form.confirmPassword) {
        nextErrors.password = 'Isi password baru terlebih dahulu.'
      }
    } else {
      if (!form.password) {
        nextErrors.password = 'Password wajib diisi.'
      } else if (form.password.length < 8) {
        nextErrors.password = 'Password minimal 8 karakter.'
      }

      if (!form.confirmPassword) {
        nextErrors.confirmPassword = 'Konfirmasi password wajib diisi.'
      } else if (form.confirmPassword !== form.password) {
        nextErrors.confirmPassword = 'Konfirmasi password tidak sama dengan password.'
      }
    }

    if (!form.roleId) nextErrors.roleId = 'Role wajib dipilih.'

    if (requiresCluster && !form.clusterId) {
      nextErrors.clusterId = 'Klaster wajib dipilih untuk role ini.'
    }

    return nextErrors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (formDisabled) return

    const nextErrors = validate()
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      setFormError('')
      return
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role_id: Number(form.roleId),
      cluster_id: requiresCluster ? Number(form.clusterId) : null,
    }

    if (isEdit) {
      if (form.password) payload.password = form.password
    } else {
      payload.password = form.password
      payload.is_active = form.status === 'aktif'
    }

    setSubmitting(true)
    setFormError('')

    try {
      const result = await onSubmit(payload)

      if (!result?.ok) {
        const mappedErrors = mapServerErrors(result?.errors)
        if (Object.keys(mappedErrors).length) {
          setErrors((prev) => ({ ...prev, ...mappedErrors }))
          setFormError('')
        } else {
          setFormError(
            result?.message ||
              (isEdit ? 'Gagal memperbarui pengguna.' : 'Gagal menambahkan pengguna.'),
          )
        }
      }
    } catch (error) {
      setFormError(
        error?.message ||
          (isEdit ? 'Gagal memperbarui pengguna.' : 'Gagal menambahkan pengguna.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const footer = (
    <>
      <Button variant="secondary" onClick={onClose} disabled={submitting}>
        Batal
      </Button>
      <Button
        type="submit"
        form={formId}
        disabled={formDisabled || roleOptions.length === 0}
      >
        {submitting ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <Save size={15} />
        )}
        {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Tambah Pengguna'}
      </Button>
    </>
  )

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEdit ? 'Edit Pengguna' : 'Tambah Pengguna'}
      description={
        isEdit
          ? 'Perbarui data akun melalui PUT /api/users/{id}. Kosongkan password jika tidak ingin mengubahnya.'
          : 'Akun baru disimpan ke database melalui POST /api/users.'
      }
      icon={UserPlus}
      size="md"
      footer={footer}
    >
      {mastersLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Loader2 size={24} className="animate-spin text-brand-600" />
          <p className="mt-2 text-sm font-semibold text-slate-700">Memuat role dan klaster...</p>
          <p className="text-xs text-slate-500">Mengambil pilihan dari server.</p>
        </div>
      ) : mastersError ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle size={22} />
          </span>
          <p className="mt-2 text-sm font-semibold text-slate-800">Gagal memuat pilihan</p>
          <p className="max-w-md text-xs leading-5 text-slate-500">{mastersError}</p>
          <Button variant="secondary" size="sm" onClick={onReloadMasters} className="mt-3">
            <RefreshCw size={14} />
            Coba Lagi
          </Button>
        </div>
      ) : (
        <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
              <p className="text-xs font-medium leading-5 text-rose-700">{formError}</p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nama Lengkap" htmlFor="user-name" required error={errors.name}>
              <input
                id="user-name"
                className="input-base"
                value={form.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="Nama dan gelar"
                autoComplete="name"
                disabled={submitting}
              />
            </FormField>
            <FormField label="Email" htmlFor="user-email" required error={errors.email}>
              <input
                id="user-email"
                type="email"
                className="input-base"
                value={form.email}
                onChange={(event) => setField('email', event.target.value)}
                placeholder="nama@puskesmasdasuk.go.id"
                autoComplete="email"
                disabled={submitting}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label={isEdit ? 'Password Baru' : 'Password'}
              htmlFor="user-password"
              required={!isEdit}
              error={errors.password}
              hint={
                !errors.password
                  ? isEdit
                    ? 'Opsional. Kosongkan jika tidak ingin mengubah password.'
                    : 'Minimal 8 karakter.'
                  : undefined
              }
            >
              <input
                id="user-password"
                type="password"
                className="input-base"
                value={form.password}
                onChange={(event) => setField('password', event.target.value)}
                placeholder={isEdit ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'}
                autoComplete="new-password"
                disabled={submitting}
              />
            </FormField>
            <FormField
              label={isEdit ? 'Konfirmasi Password Baru' : 'Konfirmasi Password'}
              htmlFor="user-confirm-password"
              required={!isEdit}
              error={errors.confirmPassword}
            >
              <input
                id="user-confirm-password"
                type="password"
                className="input-base"
                value={form.confirmPassword}
                onChange={(event) => setField('confirmPassword', event.target.value)}
                placeholder="Ulangi password"
                autoComplete="new-password"
                disabled={submitting}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Role" htmlFor="user-role" required error={errors.roleId}>
              <select
                id="user-role"
                className="input-base cursor-pointer"
                value={form.roleId}
                onChange={(event) => setField('roleId', event.target.value)}
                disabled={submitting}
              >
                <option value="">Pilih role</option>
                {roleOptions.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label="Klaster"
              htmlFor="user-cluster"
              error={errors.clusterId}
              hint={
                requiresCluster
                  ? 'Wajib untuk Pegawai dan Kepala Klaster.'
                  : 'Tidak diperlukan untuk role ini (cluster_id null).'
              }
            >
              <select
                id="user-cluster"
                className="input-base cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-50"
                value={form.clusterId}
                onChange={(event) => setField('clusterId', event.target.value)}
                disabled={!requiresCluster || submitting}
              >
                <option value="">
                  {requiresCluster ? 'Pilih klaster' : '- Lingkup puskesmas -'}
                </option>
                {clusterOptions.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {!isEdit ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Status Akun" htmlFor="user-status" required error={errors.status}>
                <select
                  id="user-status"
                  className="input-base cursor-pointer"
                  value={form.status}
                  onChange={(event) => setField('status', event.target.value)}
                  disabled={submitting}
                >
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </FormField>
            </div>
          ) : null}
        </form>
      )}
    </Modal>
  )
}
