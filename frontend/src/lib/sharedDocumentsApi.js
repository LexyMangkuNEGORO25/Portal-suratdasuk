import { ApiError, api, getToken, request } from './api'

export async function fetchSharedFolders() {
  const response = await api.get('/shared-document-folders')
  return response?.data ?? []
}

export async function createSharedFolder(data) {
  const response = await api.post('/shared-document-folders', data)
  return response?.data ?? null
}

export async function updateSharedFolder(id, data) {
  const response = await api.put(`/shared-document-folders/${id}`, data)
  return response?.data ?? null
}

export async function deleteSharedFolder(id) {
  return request(`/shared-document-folders/${id}`, { method: 'DELETE' })
}

export async function unlockSharedFolder(id, key) {
  const response = await api.post(`/shared-document-folders/${id}/unlock`, { key })
  return response?.data ?? null
}

export async function setSharedFolderAccessKey(id, key) {
  const response = await api.put(`/shared-document-folders/${id}/access-key`, { key })
  return response?.data ?? null
}

export async function resetSharedFolderAccessKey(id) {
  return request(`/shared-document-folders/${id}/access-key`, { method: 'DELETE' })
}

export async function fetchSharedDocuments(params = {}) {
  const searchParams = new URLSearchParams()

  if (params.folder_id !== undefined && params.folder_id !== null && params.folder_id !== '') {
    searchParams.set('folder_id', String(params.folder_id))
  }
  if (params.cluster_id !== undefined && params.cluster_id !== null && params.cluster_id !== '') {
    searchParams.set('cluster_id', String(params.cluster_id))
  }
  if (params.search !== undefined && params.search !== null && String(params.search).trim() !== '') {
    searchParams.set('search', String(params.search).trim())
  }
  if (params.page !== undefined && params.page !== null && params.page !== '') {
    searchParams.set('page', String(params.page))
  }
  if (params.per_page !== undefined && params.per_page !== null && params.per_page !== '') {
    searchParams.set('per_page', String(params.per_page))
  }

  const queryString = searchParams.toString()
  const path = queryString ? `/shared-documents?${queryString}` : '/shared-documents'
  const response = await api.get(path)
  return {
    items: Array.isArray(response?.data) ? response.data : [],
    meta: response?.meta ?? {
      current_page: 1,
      last_page: 1,
      per_page: 15,
      total: Array.isArray(response?.data) ? response.data.length : 0,
    },
  }
}

export async function fetchSharedDocument(id) {
  const response = await api.get(`/shared-documents/${id}`)
  return response?.data ?? null
}

export async function uploadSharedDocument(formData) {
  const response = await api.post('/shared-documents', formData)
  return response?.data ?? null
}

export async function updateSharedDocument(id, formData) {
  const response = await api.put(`/shared-documents/${id}`, formData)
  return response?.data ?? null
}

export async function deleteSharedDocument(id) {
  return request(`/shared-documents/${id}`, { method: 'DELETE' })
}

export async function downloadSharedDocument(id) {
  const headers = {}
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`/api/shared-documents/${id}/download`, {
      method: 'GET',
      headers,
    })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi Anda.', 0)
  }

  if (!response.ok) {
    let payload = null
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
    throw new ApiError(payload?.message || 'Gagal mengunduh dokumen.', response.status, payload)
  }

  const blob = await response.blob()
  const disposition = response.headers.get('Content-Disposition') || ''
  const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i)
  const filename = match ? match[1].replace(/['"]/g, '') : `dokumen-${id}`

  return { blob, filename }
}
