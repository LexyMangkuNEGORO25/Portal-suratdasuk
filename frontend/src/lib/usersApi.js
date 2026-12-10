import { api } from './api'

function toNumber(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

/**
 * Mengubah objek user dari API Laravel menjadi format yang dipakai tabel.
 * Backend mengirim role/cluster sebagai objek dan is_active sebagai boolean.
 */
export function mapUser(rawUser) {
  const role = rawUser?.role ?? null
  const cluster = rawUser?.cluster ?? null

  return {
    id: rawUser?.id ?? null,
    name: rawUser?.name ?? '',
    email: rawUser?.email ?? '',
    role: role?.name ?? '',
    roleLabel: role?.display_name ?? role?.name ?? '',
    cluster: cluster
      ? {
          id: cluster.id,
          code: cluster.code,
          name: cluster.name,
        }
      : null,
    clusterId: cluster?.code ?? null,
    status: rawUser?.is_active ? 'aktif' : 'nonaktif',
    isActive: Boolean(rawUser?.is_active),
    createdAt: rawUser?.created_at ?? null,
    updatedAt: rawUser?.updated_at ?? null,
  }
}

export async function fetchUsers({
  page = 1,
  perPage = 10,
  search = '',
  roleId = '',
  isActive = '',
  signal,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  })

  if (search) params.set('search', search)
  if (roleId) params.set('role_id', String(roleId))
  if (isActive !== '' && isActive !== null && isActive !== undefined) {
    params.set('is_active', String(isActive))
  }

  const response = await api.get(`/users?${params.toString()}`, { signal })
  const rows = Array.isArray(response?.data) ? response.data : []

  return {
    users: rows.map(mapUser),
    meta: {
      currentPage: Math.max(toNumber(response?.meta?.current_page, page), 1),
      lastPage: Math.max(toNumber(response?.meta?.last_page, 1), 1),
      perPage: Math.max(toNumber(response?.meta?.per_page, perPage), 1),
      total: Math.max(toNumber(response?.meta?.total, rows.length), 0),
    },
  }
}

/**
 * Total global untuk kartu statistik. Dipisahkan dari daftar agar angka tetap
 * benar saat pengguna sedang memakai pencarian atau filter.
 */
export async function fetchUserStats({ signal } = {}) {
  const [all, active, inactive] = await Promise.all([
    api.get('/users?per_page=1', { signal }),
    api.get('/users?per_page=1&is_active=1', { signal }),
    api.get('/users?per_page=1&is_active=0', { signal }),
  ])

  return {
    total: toNumber(all?.meta?.total),
    active: toNumber(active?.meta?.total),
    inactive: toNumber(inactive?.meta?.total),
  }
}

/**
 * Opsi role untuk filter dan form tambah pengguna, memakai ID database
 * dari GET /api/roles.
 */
export async function fetchRoleOptions({ signal } = {}) {
  const response = await api.get('/roles', { signal })
  const rows = Array.isArray(response?.data) ? response.data : []

  return rows.map((role) => ({
    id: role.id,
    name: role.name,
    label: role.display_name || role.name,
  }))
}

/**
 * Opsi klaster untuk form tambah pengguna, memakai ID database
 * dari GET /api/clusters.
 */
export async function fetchClusterOptions({ signal } = {}) {
  const response = await api.get('/clusters', { signal })
  const rows = Array.isArray(response?.data) ? response.data : []

  return rows.map((cluster) => ({
    id: cluster.id,
    code: cluster.code,
    name: cluster.name,
    label: `${cluster.code} - ${cluster.name}`,
  }))
}

/**
 * Membuat pengguna baru melalui POST /api/users.
 */
export async function createUser(payload) {
  const response = await api.post('/users', payload)

  return response?.data?.user ? mapUser(response.data.user) : null
}

/**
 * Mengambil detail satu pengguna untuk form edit. Mengembalikan ID role dan
 * klaster numerik agar bisa langsung dipakai sebagai nilai select.
 */
export async function fetchUserById(id, { signal } = {}) {
  const response = await api.get(`/users/${id}`, { signal })
  const rawUser = response?.data?.user

  if (!rawUser) {
    throw new Error('Detail pengguna tidak tersedia.')
  }

  return {
    id: rawUser.id,
    name: rawUser.name ?? '',
    email: rawUser.email ?? '',
    roleId: rawUser.role?.id ?? '',
    roleName: rawUser.role?.name ?? '',
    clusterId: rawUser.cluster?.id ?? '',
    isActive: Boolean(rawUser.is_active),
  }
}

/**
 * Memperbarui pengguna melalui PUT /api/users/{id}.
 */
export async function updateUser(id, payload) {
  const response = await api.put(`/users/${id}`, payload)

  return response?.data?.user ? mapUser(response.data.user) : null
}

/**
 * Mengubah status aktif/nonaktif melalui PATCH /api/users/{id}/status.
 */
export async function updateUserStatus(id, isActive) {
  const response = await api.patch(`/users/${id}/status`, {
    is_active: Boolean(isActive),
  })

  return response?.data?.user ? mapUser(response.data.user) : null
}

