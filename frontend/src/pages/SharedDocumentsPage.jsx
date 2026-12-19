import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  Folder,
  FolderPlus,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Search,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react'
import Button from '../components/ui/Button'
import useAuth from '../hooks/useAuth'
import useToast from '../hooks/useToast'
import {
  createSharedFolder,
  deleteSharedDocument,
  deleteSharedFolder,
  downloadSharedDocument,
  fetchSharedDocuments,
  fetchSharedFolders,
  resetSharedFolderAccessKey,
  setSharedFolderAccessKey,
  unlockSharedFolder,
  updateSharedDocument,
  updateSharedFolder,
  uploadSharedDocument,
} from '../lib/sharedDocumentsApi'

const MAX_FOLDER_DEPTH = 10

function formatFileSize(bytes) {
  const size = Number(bytes || 0)
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(isoString) {
  if (!isoString) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export default function SharedDocumentsPage() {
  const { user } = useAuth()
  const toast = useToast()

  const isAdmin = user?.role === 'admin'
  const isKepalaKlaster = user?.role === 'kepala_klaster'

  const [folders, setFolders] = useState([])
  const [documents, setDocuments] = useState([])
  const [currentFolderId, setCurrentFolderId] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 15, total: 0 })
  const requestIdRef = useRef(0)
  const isMountedRef = useRef(true)
  const lastValidFolderIdRef = useRef(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Modals
  const [folderModal, setFolderModal] = useState({ open: false, mode: 'create', folder: null })
  const [folderForm, setFolderForm] = useState({ name: '', description: '', parent_id: '', key: '' })
  const [showFolderKey, setShowFolderKey] = useState(false)

  const [docModal, setDocModal] = useState({ open: false, mode: 'create', doc: null })
  const [docForm, setDocForm] = useState({ folder_id: '', title: '', description: '', file: null })

  const [detailDoc, setDetailDoc] = useState(null)

  // Unlock modal state
  const [unlockModal, setUnlockModal] = useState({ open: false, folder: null })
  const [unlockKey, setUnlockKey] = useState('')
  const [showUnlockKey, setShowUnlockKey] = useState(false)
  const [unlocking, setUnlocking] = useState(false)

  // Admin Access Key management modal state
  const [accessKeyModal, setAccessKeyModal] = useState({ open: false, mode: 'set', folder: null })
  const [accessKeyForm, setAccessKeyForm] = useState({ key: '', confirmKey: '' })
  const [showAccessKey, setShowAccessKey] = useState(false)
  const [savingAccessKey, setSavingAccessKey] = useState(false)

  const [resetKeyModal, setResetKeyModal] = useState({ open: false, folder: null })
  const [resettingKey, setResettingKey] = useState(false)

  const loadData = useCallback(async () => {
    requestIdRef.current += 1
    const requestId = requestIdRef.current

    setLoading(true)
    setError('')
    try {
      const [foldersData, docsResult] = await Promise.all([
        fetchSharedFolders(),
        fetchSharedDocuments({
          folder_id: currentFolderId ?? undefined,
          search: search.trim() || undefined,
          page,
        }),
      ])
      if (!isMountedRef.current || requestId !== requestIdRef.current) {
        return
      }
      setFolders(Array.isArray(foldersData) ? foldersData : [])
      const items = Array.isArray(docsResult?.items) ? docsResult.items : []
      const nextMeta = docsResult?.meta ?? { current_page: 1, last_page: 1, per_page: 15, total: items.length }
      setDocuments(items)
      setMeta(nextMeta)
      lastValidFolderIdRef.current = currentFolderId
      if (nextMeta.last_page > 0 && page > nextMeta.last_page) {
        setPage(nextMeta.last_page)
      }
    } catch (err) {
      if (!isMountedRef.current || requestId !== requestIdRef.current) {
        return
      }
      if (err?.status === 423) {
        const rootId = err?.payload?.root_folder_id
        const rootName = err?.payload?.root_folder_name || 'Folder Utama'
        if (rootId) {
          setUnlockKey('')
          setShowUnlockKey(false)
          setUnlockModal({
            open: true,
            folder: { id: rootId, name: rootName, is_locked: true, is_unlocked: false },
          })
          if (currentFolderId !== lastValidFolderIdRef.current) {
            setCurrentFolderId(lastValidFolderIdRef.current)
            setPage(1)
          }
          return
        }
      }
      setError(err?.message || 'Gagal memuat data arsip dokumen bersama.')
    } finally {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [currentFolderId, search, page])

  const resolveRootFolder = useCallback(
    (folder) => {
      if (!folder) return null
      const byId = new Map(folders.map((f) => [f.id, f]))
      const visited = new Set()
      let cursor = folder
      while (cursor?.parent_id && byId.has(cursor.parent_id) && !visited.has(cursor.id)) {
        visited.add(cursor.id)
        cursor = byId.get(cursor.parent_id)
      }
      return cursor
    },
    [folders],
  )

  const selectFolder = (folderId) => {
    if (folderId === null || folderId === undefined) {
      setCurrentFolderId(null)
      setPage(1)
      return
    }
    const target = folders.find((f) => f.id === folderId)
    if (target?.is_locked && !target?.is_unlocked) {
      const rootFolder = resolveRootFolder(target) || target
      setUnlockKey('')
      setShowUnlockKey(false)
      setUnlockModal({ open: true, folder: rootFolder })
      return
    }
    setCurrentFolderId(folderId)
    setPage(1)
  }

  const closeUnlockModal = () => {
    if (unlocking) return
    setUnlockModal({ open: false, folder: null })
    setUnlockKey('')
    setShowUnlockKey(false)
  }

  async function handleUnlockSubmit(e) {
    e.preventDefault()
    if (unlocking || !unlockModal.folder?.id) return
    if (!unlockKey.trim()) {
      toast.error('Kunci akses wajib diisi.')
      return
    }

    const targetFolder = unlockModal.folder
    setUnlocking(true)
    try {
      await unlockSharedFolder(targetFolder.id, unlockKey)
      toast.success('Folder berhasil dibuka.')
      setUnlockModal({ open: false, folder: null })
      setUnlockKey('')
      setShowUnlockKey(false)
      if (currentFolderId !== targetFolder.id) {
        setCurrentFolderId(targetFolder.id)
        setPage(1)
      } else {
        await loadData()
      }
    } catch (err) {
      if (err?.status === 422) {
        toast.error(err?.message || 'Kunci akses tidak sesuai.')
      } else if (err?.status === 429) {
        toast.error(err?.message || 'Terlalu banyak percobaan. Silakan coba lagi nanti.')
      } else if (err?.status === 403) {
        toast.error(err?.message || 'Anda tidak memiliki izin untuk membuka folder ini.')
      } else {
        toast.error(err?.message || 'Gagal membuka folder.')
      }
    } finally {
      setUnlocking(false)
    }
  }

  const openAccessKeyModal = (folder, mode) => {
    setAccessKeyForm({ key: '', confirmKey: '' })
    setShowAccessKey(false)
    setAccessKeyModal({ open: true, mode, folder })
  }

  const closeAccessKeyModal = () => {
    if (savingAccessKey) return
    setAccessKeyModal({ open: false, mode: 'set', folder: null })
    setAccessKeyForm({ key: '', confirmKey: '' })
    setShowAccessKey(false)
  }

  async function handleAccessKeySubmit(e) {
    e.preventDefault()
    if (savingAccessKey || !accessKeyModal.folder?.id) return

    const key = accessKeyForm.key
    const confirmKey = accessKeyForm.confirmKey

    if (!key || !confirmKey) {
      toast.error('Kunci akses dan konfirmasi kunci wajib diisi.')
      return
    }
    if (key.length < 4 || key.length > 100) {
      toast.error('Kunci akses harus terdiri dari 4 hingga 100 karakter.')
      return
    }
    if (key !== confirmKey) {
      toast.error('Konfirmasi kunci akses tidak sama.')
      return
    }

    setSavingAccessKey(true)
    try {
      await setSharedFolderAccessKey(accessKeyModal.folder.id, key)
      toast.success(
        accessKeyModal.mode === 'set'
          ? 'Kunci akses folder utama berhasil diatur.'
          : 'Kunci akses folder utama berhasil diganti.',
      )
      setAccessKeyModal({ open: false, mode: 'set', folder: null })
      setAccessKeyForm({ key: '', confirmKey: '' })
      setShowAccessKey(false)
      await loadData()
    } catch (err) {
      if (err?.status === 422) {
        toast.error(err?.message || 'Kunci akses tidak valid.')
      } else if (err?.status === 429) {
        toast.error(err?.message || 'Terlalu banyak percobaan. Silakan coba lagi nanti.')
      } else if (err?.status === 403) {
        toast.error(err?.message || 'Anda tidak memiliki izin untuk mengelola kunci akses.')
      } else {
        toast.error(err?.message || 'Gagal menyimpan kunci akses.')
      }
    } finally {
      setSavingAccessKey(false)
    }
  }

  const openResetKeyModal = (folder) => {
    if (!folder || folder.parent_id !== null) return
    setResetKeyModal({ open: true, folder })
  }

  const closeResetKeyModal = () => {
    if (resettingKey) return
    setResetKeyModal({ open: false, folder: null })
  }

  async function handleResetKeyConfirm() {
    if (resettingKey || !resetKeyModal.folder?.id) return
    setResettingKey(true)
    try {
      await resetSharedFolderAccessKey(resetKeyModal.folder.id)
      toast.success('Kunci akses folder utama berhasil dihapus.')
      setResetKeyModal({ open: false, folder: null })
      await loadData()
    } catch (err) {
      if (err?.status === 403) {
        toast.error(err?.message || 'Anda tidak memiliki izin untuk menghapus kunci akses.')
      } else if (err?.status === 429) {
        toast.error(err?.message || 'Terlalu banyak percobaan. Silakan coba lagi nanti.')
      } else {
        toast.error(err?.message || 'Gagal menghapus kunci akses.')
      }
    } finally {
      setResettingKey(false)
    }
  }

  const handleSearchChange = (value) => {
    setSearch(value)
    setPage(1)
  }

  useEffect(() => {
    loadData()
  }, [loadData])

  const breadcrumbs = useMemo(() => {
    const trail = []
    let cursorId = currentFolderId
    const byId = new Map(folders.map((f) => [f.id, f]))
    const visited = new Set()

    while (cursorId && byId.has(cursorId) && !visited.has(cursorId)) {
      visited.add(cursorId)
      const folder = byId.get(cursorId)
      trail.unshift(folder)
      cursorId = folder.parent_id
    }
    return trail
  }, [folders, currentFolderId])

  const currentFolder = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : null

  const visibleFolders = useMemo(() => {
    return folders.filter((f) => (f.parent_id ?? null) === (currentFolderId ?? null))
  }, [folders, currentFolderId])

  const parentFolderOptions = useMemo(() => {
    const byId = new Map(folders.map((folder) => [folder.id, folder]))
    const childrenByParent = new Map()

    for (const folder of folders) {
      const parentId = folder.parent_id ?? null
      if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, [])
      childrenByParent.get(parentId).push(folder.id)
    }

    const depthOf = (folder) => {
      let depth = 1
      const visited = new Set()
      let cursor = folder

      while (cursor && !visited.has(cursor.id)) {
        visited.add(cursor.id)
        const parent = cursor.parent_id ? byId.get(cursor.parent_id) : null
        if (!parent) break
        depth += 1
        cursor = parent
      }

      return depth
    }

    const editedFolder = folderModal.mode === 'edit' ? folderModal.folder : null
    const excludedIds = new Set()
    let editedSubtreeHeight = 1

    if (editedFolder?.id) {
      excludedIds.add(editedFolder.id)
      const queue = [{ id: editedFolder.id, level: 1 }]

      for (let index = 0; index < queue.length; index += 1) {
        const { id, level } = queue[index]
        editedSubtreeHeight = Math.max(editedSubtreeHeight, level)

        const children = childrenByParent.get(id) ?? []
        for (const childId of children) {
          if (excludedIds.has(childId)) continue
          excludedIds.add(childId)
          queue.push({ id: childId, level: level + 1 })
        }
      }
    }

    return folders
      .filter((folder) => !excludedIds.has(folder.id))
      .filter((folder) => depthOf(folder) + editedSubtreeHeight <= MAX_FOLDER_DEPTH)
  }, [folders, folderModal.mode, folderModal.folder])

  function openCreateFolder() {
    setFolderForm({
      name: '',
      description: '',
      parent_id: currentFolderId ? String(currentFolderId) : '',
      key: '',
    })
    setShowFolderKey(false)
    setFolderModal({ open: true, mode: 'create', folder: null })
  }

  function openEditFolder(folder) {
    setFolderForm({
      name: folder.name || '',
      description: folder.description || '',
      parent_id: folder.parent_id ? String(folder.parent_id) : '',
      key: '',
    })
    setShowFolderKey(false)
    setFolderModal({ open: true, mode: 'edit', folder })
  }

  async function handleFolderSubmit(e) {
    e.preventDefault()
    if (submitting) return
    if (!folderForm.name.trim()) {
      toast.error('Nama folder wajib diisi.')
      return
    }
    const isSubfolder = Boolean(folderForm.parent_id)
    if (folderModal.mode === 'create') {
      if (isSubfolder && !folderForm.key) {
        toast.error('Kunci akses wajib diisi untuk subfolder.')
        return
      }
      if (folderForm.key && (folderForm.key.length < 4 || folderForm.key.length > 100)) {
        toast.error('Kunci akses harus terdiri dari 4 hingga 100 karakter.')
        return
      }
    }
    setSubmitting(true)
    try {
      const payload = {
        name: folderForm.name.trim(),
        description: folderForm.description.trim() || null,
        parent_id: folderForm.parent_id ? Number(folderForm.parent_id) : null,
      }
      if (folderModal.mode === 'create' && folderForm.key) {
        payload.key = folderForm.key
      }
      if (folderModal.mode === 'create') {
        await createSharedFolder(payload)
        toast.success('Folder berhasil dibuat.')
      } else {
        await updateSharedFolder(folderModal.folder.id, payload)
        toast.success('Folder berhasil diperbarui.')
      }
      setFolderModal({ open: false, mode: 'create', folder: null })
      setFolderForm({ name: '', description: '', parent_id: '', key: '' })
      setShowFolderKey(false)
      await loadData()
    } catch (err) {
      toast.error(err?.message || 'Gagal menyimpan folder.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteFolder(folder) {
    if (!window.confirm(`Hapus folder "${folder.name}"?`)) return
    try {
      await deleteSharedFolder(folder.id)
      toast.success('Folder berhasil dihapus.')
      if (currentFolderId === folder.id) {
        selectFolder(folder.parent_id ?? null)
      }
      await loadData()
    } catch (err) {
      toast.error(err?.message || 'Folder tidak dapat dihapus.')
    }
  }

  function openUploadDoc() {
    setDocForm({
      folder_id: currentFolderId ? String(currentFolderId) : folders[0]?.id ? String(folders[0].id) : '',
      title: '',
      description: '',
      file: null,
    })
    setDocModal({ open: true, mode: 'create', doc: null })
  }

  function openEditDoc(doc) {
    setDocForm({
      folder_id: doc.folder_id ? String(doc.folder_id) : '',
      title: doc.title || '',
      description: doc.description || '',
      file: null,
    })
    setDocModal({ open: true, mode: 'edit', doc })
  }

  async function handleDocSubmit(e) {
    e.preventDefault()
    if (!docForm.folder_id) {
      toast.error('Folder tujuan wajib dipilih.')
      return
    }
    if (!docForm.title.trim()) {
      toast.error('Judul dokumen wajib diisi.')
      return
    }
    if (docModal.mode === 'create' && !docForm.file) {
      toast.error('File dokumen wajib dipilih.')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('folder_id', String(docForm.folder_id))
      formData.append('title', docForm.title.trim())
      formData.append('description', docForm.description.trim())
      if (docForm.file) {
        formData.append('file', docForm.file)
      }

      if (docModal.mode === 'create') {
        await uploadSharedDocument(formData)
        toast.success('Dokumen berhasil diunggah.')
      } else {
        await updateSharedDocument(docModal.doc.id, formData)
        toast.success('Dokumen berhasil diperbarui.')
      }

      setDocModal({ open: false, mode: 'create', doc: null })
      await loadData()
    } catch (err) {
      toast.error(err?.message || 'Gagal menyimpan dokumen.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteDoc(doc) {
    if (!window.confirm(`Hapus dokumen "${doc.title}"?`)) return
    try {
      await deleteSharedDocument(doc.id)
      toast.success('Dokumen berhasil dihapus.')
      await loadData()
    } catch (err) {
      toast.error(err?.message || 'Gagal menghapus dokumen.')
    }
  }

  async function handleDownload(doc) {
    try {
      const { blob, filename } = await downloadSharedDocument(doc.id)
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = doc.file_name || filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(err?.message || 'Gagal mengunduh dokumen.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Arsip Dokumen Bersama
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Penyimpanan dokumen bersama antar-klaster UPT Puskesmas Dasuk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin ? (
            <Button variant="secondary" onClick={openCreateFolder}>
              <FolderPlus size={16} />
              Buat Folder
            </Button>
          ) : null}

          {isKepalaKlaster ? (
            <Button onClick={openUploadDoc}>
              <Upload size={16} />
              Upload Dokumen
            </Button>
          ) : null}
        </div>
      </div>

      {/* Breadcrumb & Search */}
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm">
          {currentFolderId !== null ? (
            <button
              type="button"
              onClick={() => selectFolder(currentFolder?.parent_id ?? null)}
              className="mr-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              title="Kembali ke folder induk"
            >
              <ArrowLeft size={14} />
              Kembali
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => selectFolder(null)}
            className={`rounded-lg px-2 py-1 font-semibold transition ${
              currentFolderId === null
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Arsip Dokumen Bersama
          </button>
          {breadcrumbs.map((folder) => (
            <div key={folder.id} className="flex items-center gap-1.5">
              <ChevronRight size={14} className="text-slate-400" />
              <button
                type="button"
                onClick={() => selectFolder(folder.id)}
                className={`rounded-lg px-2 py-1 font-semibold transition ${
                  currentFolderId === folder.id
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {folder.name}
              </button>
            </div>
          ))}
        </nav>

        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari judul atau nama file..."
            className="input-base pl-9"
          />
        </div>
      </div>

      {/* Error State */}
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {/* Loading State */}
      {loading ? (
        <div className="card flex items-center justify-center py-14 text-sm text-slate-500">
          <Loader2 size={18} className="mr-2 animate-spin text-brand-600" />
          Memuat arsip dokumen bersama...
        </div>
      ) : (
        <>
          {/* Folder Grid */}
          {visibleFolders.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                Daftar Folder
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleFolders.map((folder) => (
                  <div
                    key={folder.id}
                    className="card flex items-start justify-between gap-3 p-4 transition hover:border-brand-200"
                  >
                    <button
                      type="button"
                      onClick={() => selectFolder(folder.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                        {folder.is_locked && !folder.is_unlocked ? (
                          <Lock size={20} />
                        ) : (
                          <Folder size={20} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-slate-800">{folder.name}</p>
                          {folder.is_locked ? (
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                folder.is_unlocked
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {folder.is_unlocked ? <Unlock size={10} /> : <Lock size={10} />}
                              {folder.is_unlocked ? 'Terbuka' : 'Terkunci'}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                          {folder.description || 'Tidak ada deskripsi'}
                        </p>
                        <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                          {folder.documents_count ?? 0} dokumen • {folder.children_count ?? 0} subfolder
                        </p>
                      </div>
                    </button>

                    {isAdmin ? (
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditFolder(folder)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Ubah folder"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFolder(folder)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus folder"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {!folder.is_locked ? (
                            <button
                              type="button"
                              onClick={() => openAccessKeyModal(folder, 'set')}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <KeyRound size={12} />
                              Atur Kunci
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => openAccessKeyModal(folder, 'change')}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <KeyRound size={12} />
                                Ganti Kunci
                              </button>
                              {folder.parent_id === null ? (
                                <button
                                  type="button"
                                  onClick={() => openResetKeyModal(folder)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  Hapus Kunci
                                </button>
                              ) : null}
                            </>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Documents List */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
              Daftar Dokumen ({documents.length})
            </h2>

            {documents.length === 0 ? (
              <div className="card py-12 text-center text-sm text-slate-500">
                Belum ada dokumen pada folder ini.
              </div>
            ) : (
              <div className="card overflow-hidden">
                <div className="table-wrap">
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>Dokumen</th>
                        <th>Folder</th>
                        <th>Asal Klaster</th>
                        <th>Pengunggah</th>
                        <th>Tanggal</th>
                        <th>Ukuran</th>
                        <th className="text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((doc) => (
                        <tr key={doc.id}>
                          <td>
                            <div className="flex items-start gap-2.5">
                              <FileText size={17} className="mt-0.5 shrink-0 text-brand-600" />
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-800">{doc.title}</p>
                                <p className="truncate text-xs text-slate-400">{doc.file_name}</p>
                              </div>
                            </div>
                          </td>
                          <td className="text-xs text-slate-600">{doc.folder?.name || '-'}</td>
                          <td>
                            <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                              {doc.cluster ? `${doc.cluster.code} - ${doc.cluster.name}` : '-'}
                            </span>
                          </td>
                          <td className="text-xs text-slate-600">{doc.uploader?.name || '-'}</td>
                          <td className="text-xs text-slate-500">{formatDate(doc.created_at)}</td>
                          <td className="text-xs text-slate-500">{formatFileSize(doc.file_size)}</td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailDoc(doc)}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                title="Detail"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownload(doc)}
                                className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"
                                title="Unduh"
                              >
                                <Download size={16} />
                              </button>
                              {isKepalaKlaster ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditDoc(doc)}
                                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                                    title="Edit"
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDoc(doc)}
                                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                                    title="Hapus"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span>
                    Halaman {meta.current_page} dari {meta.last_page} ({meta.total} dokumen)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      disabled={page >= meta.last_page || loading}
                      onClick={() => setPage((prev) => Math.min(meta.last_page, prev + 1))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Modal Unlock Folder */}
      {unlockModal.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Buka Folder Terkunci</h3>
              <button
                type="button"
                onClick={closeUnlockModal}
                disabled={unlocking}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Masukkan kunci akses untuk membuka folder{' '}
              <span className="font-semibold text-slate-900">{unlockModal.folder?.name}</span>.
            </p>
            <form onSubmit={handleUnlockSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-base">Kunci Akses</label>
                <div className="relative">
                  <input
                    type={showUnlockKey ? 'text' : 'password'}
                    value={unlockKey}
                    onChange={(e) => setUnlockKey(e.target.value)}
                    disabled={unlocking}
                    className="input-base pr-10 disabled:cursor-not-allowed disabled:bg-slate-100"
                    placeholder="Masukkan kunci akses..."
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowUnlockKey((v) => !v)}
                    disabled={unlocking}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                    title={showUnlockKey ? 'Sembunyikan kunci' : 'Tampilkan kunci'}
                  >
                    {showUnlockKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={closeUnlockModal} disabled={unlocking}>
                  Batal
                </Button>
                <Button type="submit" loading={unlocking}>
                  Buka Folder
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Atur / Ganti Kunci Akses (Admin) */}
      {accessKeyModal.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {accessKeyModal.mode === 'set' ? 'Atur Kunci Akses' : 'Ganti Kunci Akses'}
              </h3>
              <button
                type="button"
                onClick={closeAccessKeyModal}
                disabled={savingAccessKey}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Folder utama:{' '}
              <span className="font-semibold text-slate-900">{accessKeyModal.folder?.name}</span>
            </p>
            <form onSubmit={handleAccessKeySubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-base">Kunci Akses Baru</label>
                <div className="relative">
                  <input
                    type={showAccessKey ? 'text' : 'password'}
                    value={accessKeyForm.key}
                    onChange={(e) => setAccessKeyForm((p) => ({ ...p, key: e.target.value }))}
                    disabled={savingAccessKey}
                    className="input-base pr-10 disabled:cursor-not-allowed disabled:bg-slate-100"
                    placeholder="Minimal 4 karakter..."
                    minLength={4}
                    maxLength={100}
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowAccessKey((v) => !v)}
                    disabled={savingAccessKey}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                    title={showAccessKey ? 'Sembunyikan kunci' : 'Tampilkan kunci'}
                  >
                    {showAccessKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label-base">Konfirmasi Kunci Akses</label>
                <input
                  type={showAccessKey ? 'text' : 'password'}
                  value={accessKeyForm.confirmKey}
                  onChange={(e) => setAccessKeyForm((p) => ({ ...p, confirmKey: e.target.value }))}
                  disabled={savingAccessKey}
                  className="input-base disabled:cursor-not-allowed disabled:bg-slate-100"
                  placeholder="Ulangi kunci akses..."
                  minLength={4}
                  maxLength={100}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={closeAccessKeyModal} disabled={savingAccessKey}>
                  Batal
                </Button>
                <Button type="submit" loading={savingAccessKey}>
                  {accessKeyModal.mode === 'set' ? 'Simpan Kunci' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Konfirmasi Hapus Kunci Akses (Admin) */}
      {resetKeyModal.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Hapus Kunci Akses</h3>
              <button
                type="button"
                onClick={closeResetKeyModal}
                disabled={resettingKey}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus kunci akses untuk folder utama{' '}
              <span className="font-semibold text-slate-900">{resetKeyModal.folder?.name}</span>?
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Setelah kunci dihapus, folder ini dan seluruh subfolder serta dokumen di dalamnya tidak lagi memerlukan Access Key untuk dibuka.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeResetKeyModal} disabled={resettingKey}>
                Batal
              </Button>
              <Button variant="danger" onClick={handleResetKeyConfirm} loading={resettingKey}>
                Hapus Kunci
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Modal Tambah/Edit Folder (Admin) */}
      {folderModal.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {folderModal.mode === 'create' ? 'Buat Folder' : 'Edit Folder'}
              </h3>
              <button
                type="button"
                onClick={() => setFolderModal({ open: false, mode: 'create', folder: null })}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleFolderSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-base">Nama Folder</label>
                <input
                  type="text"
                  value={folderForm.name}
                  onChange={(e) => setFolderForm((p) => ({ ...p, name: e.target.value }))}
                  className="input-base"
                  placeholder="Contoh: SOP Pelayanan"
                  required
                />
              </div>
              <div>
                <label className="label-base">Folder Induk (Opsional)</label>
                <select
                  value={folderForm.parent_id}
                  onChange={(e) => setFolderForm((p) => ({ ...p, parent_id: e.target.value }))}
                  className="input-base"
                >
                  <option value="">-- Root (Tanpa Induk) --</option>
                  {parentFolderOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              {folderModal.mode === 'create' ? (
                <div>
                  <label className="label-base">
                    Kunci Akses {folderForm.parent_id ? '(Wajib)' : '(Opsional)'}
                  </label>
                  <div className="relative">
                    <input
                      type={showFolderKey ? 'text' : 'password'}
                      value={folderForm.key}
                      onChange={(e) => setFolderForm((p) => ({ ...p, key: e.target.value }))}
                      disabled={submitting}
                      className="input-base pr-10 disabled:cursor-not-allowed disabled:bg-slate-100"
                      placeholder={
                        folderForm.parent_id
                          ? 'Minimal 4 karakter...'
                          : 'Kosongkan jika folder utama tidak dikunci...'
                      }
                      minLength={4}
                      maxLength={100}
                      required={Boolean(folderForm.parent_id)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowFolderKey((v) => !v)}
                      disabled={submitting}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                      title={showFolderKey ? 'Sembunyikan kunci' : 'Tampilkan kunci'}
                    >
                      {showFolderKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {folderForm.parent_id
                      ? 'Minimal 4 karakter. Kunci ini berlaku untuk subfolder beserta seluruh turunannya.'
                      : 'Folder utama boleh tidak dikunci.'}
                  </p>
                </div>
              ) : null}
              <div>
                <label className="label-base">Deskripsi (Opsional)</label>
                <textarea
                  rows={3}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-base"
                  placeholder="Keterangan singkat folder..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setFolderModal({ open: false, mode: 'create', folder: null })}
                >
                  Batal
                </Button>
                <Button type="submit" loading={submitting}>
                  Simpan
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Upload/Edit Dokumen (Kepala Klaster) */}
      {docModal.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {docModal.mode === 'create' ? 'Upload Dokumen Bersama' : 'Edit Dokumen Bersama'}
              </h3>
              <button
                type="button"
                onClick={() => setDocModal({ open: false, mode: 'create', doc: null })}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleDocSubmit} className="mt-4 space-y-4">
              <div>
                <label className="label-base">Folder Tujuan</label>
                <select
                  value={docForm.folder_id}
                  onChange={(e) => setDocForm((p) => ({ ...p, folder_id: e.target.value }))}
                  className="input-base"
                  required
                >
                  <option value="">-- Pilih Folder --</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-base">Judul Dokumen</label>
                <input
                  type="text"
                  value={docForm.title}
                  onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
                  className="input-base"
                  placeholder="Masukkan judul dokumen"
                  required
                />
              </div>
              {folderModal.mode === 'create' ? (
                <div>
                  <label className="label-base">
                    Kunci Akses {folderForm.parent_id ? '(Wajib)' : '(Opsional)'}
                  </label>
                  <div className="relative">
                    <input
                      type={showFolderKey ? 'text' : 'password'}
                      value={folderForm.key}
                      onChange={(e) => setFolderForm((p) => ({ ...p, key: e.target.value }))}
                      disabled={submitting}
                      className="input-base pr-10 disabled:cursor-not-allowed disabled:bg-slate-100"
                      placeholder={
                        folderForm.parent_id
                          ? 'Minimal 4 karakter...'
                          : 'Kosongkan jika folder utama tidak dikunci...'
                      }
                      minLength={4}
                      maxLength={100}
                      required={Boolean(folderForm.parent_id)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowFolderKey((v) => !v)}
                      disabled={submitting}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50"
                      title={showFolderKey ? 'Sembunyikan kunci' : 'Tampilkan kunci'}
                    >
                      {showFolderKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {folderForm.parent_id
                      ? 'Minimal 4 karakter. Kunci ini berlaku untuk subfolder beserta seluruh turunannya.'
                      : 'Folder utama boleh tidak dikunci.'}
                  </p>
                </div>
              ) : null}
              <div>
                <label className="label-base">Deskripsi (Opsional)</label>
                <textarea
                  rows={3}
                  value={docForm.description}
                  onChange={(e) => setDocForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-base"
                  placeholder="Catatan atau ringkasan dokumen..."
                />
              </div>
              <div>
                <label className="label-base">
                  File Dokumen {docModal.mode === 'edit' ? '(Opsional, isi jika ingin mengganti)' : ''}
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setDocForm((p) => ({ ...p, file: e.target.files?.[0] || null }))}
                  className="input-base"
                  required={docModal.mode === 'create'}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Format: PDF, DOC, DOCX, JPG, JPEG, PNG. Maksimal 10 MB.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setDocModal({ open: false, mode: 'create', doc: null })}
                >
                  Batal
                </Button>
                <Button type="submit" loading={submitting}>
                  {docModal.mode === 'create' ? 'Unggah' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Detail Dokumen */}
      {detailDoc ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Detail Dokumen</h3>
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-400">Judul</p>
                <p className="font-semibold text-slate-800">{detailDoc.title}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Deskripsi</p>
                <p className="text-slate-600">{detailDoc.description || '-'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-400">Folder</p>
                  <p className="text-slate-700">{detailDoc.folder?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Asal Klaster</p>
                  <p className="text-slate-700">
                    {detailDoc.cluster ? `${detailDoc.cluster.code} - ${detailDoc.cluster.name}` : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Pengunggah</p>
                  <p className="text-slate-700">{detailDoc.uploader?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">Ukuran File</p>
                  <p className="text-slate-700">{formatFileSize(detailDoc.file_size)}</p>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Nama File</p>
                <p className="break-all text-slate-700">{detailDoc.file_name}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDetailDoc(null)}>
                Tutup
              </Button>
              <Button onClick={() => handleDownload(detailDoc)}>
                <Download size={16} />
                Unduh Dokumen
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
