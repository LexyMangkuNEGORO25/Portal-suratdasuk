import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { createSeedData } from '../data/seed'
import { createId } from '../utils/ids'
import { clearAllFiles } from '../utils/fileStorage'
import useAuth from '../hooks/useAuth'

export const DataContext = createContext(null)

const DATA_KEY = 'psp_portal_data_v1'
const DATA_VERSION_KEY = 'psp_portal_data_version'
const DATA_VERSION = '2'

function readData() {
  const seed = createSeedData()
  try {
    const storage = window.localStorage

    // Versi 2 adalah kondisi awal tanpa data bawaan. Data lama dibersihkan satu kali
    // agar data operasional yang dibuat setelahnya tidak ikut terhapus.
    if (storage.getItem(DATA_VERSION_KEY) !== DATA_VERSION) {
      storage.removeItem(DATA_KEY)
      storage.setItem(DATA_VERSION_KEY, DATA_VERSION)
      clearAllFiles().catch(() => {})
      return seed
    }

    const raw = storage.getItem(DATA_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw)
    return { ...seed, ...parsed }
  } catch {
    return seed
  }
}

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [data, setData] = useState(readData)

  useEffect(() => {
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(data))
    } catch {
      // Data tetap tersedia selama sesi berjalan.
    }
  }, [data])

  const logActivity = useCallback(
    (activity, module, description, actor = null) => {
      const current = actor || user
      if (!current) return
      const entry = {
        id: createId('act'),
        userName: current.name,
        userRole: current.role,
        activity,
        module,
        time: new Date().toISOString(),
        description,
      }
      setData((prev) => ({ ...prev, aktivitas: [entry, ...prev.aktivitas] }))
    },
    [user],
  )

  const addSurat = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('srt') }
      setData((prev) => ({ ...prev, surat: [item, ...prev.surat] }))
      logActivity(
        'Menambahkan surat',
        'Arsip Surat',
        `${item.judul} (${item.nomor}) ditambahkan sebagai draft.`,
      )
      return item
    },
    [logActivity],
  )

  const updateSurat = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        surat: prev.surat.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }))
      if (logInfo) {
        logActivity(
          logInfo.activity || 'Memperbarui surat',
          'Arsip Surat',
          logInfo.description || 'Data surat diperbarui.',
        )
      }
    },
    [logActivity],
  )

  const addInventaris = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('inv') }
      setData((prev) => ({ ...prev, inventaris: [item, ...prev.inventaris] }))
      logActivity(
        'Menambahkan inventaris',
        'Inventaris',
        `${item.nama} (${item.kode}) ditambahkan.`,
      )
      return item
    },
    [logActivity],
  )

  const updateInventaris = useCallback(
    (id, patch) => {
      setData((prev) => ({
        ...prev,
        inventaris: prev.inventaris.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }))
      logActivity(
        'Memperbarui inventaris',
        'Inventaris',
        `${patch.nama || 'Data inventaris'} diperbarui.`,
      )
    },
    [logActivity],
  )

  const addPengadaan = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('pgd') }
      setData((prev) => ({ ...prev, pengadaan: [item, ...prev.pengadaan] }))
      logActivity(
        'Mengajukan pengadaan',
        'Pengadaan',
        `${item.kebutuhan} diajukan untuk ${item.clusterId}.`,
      )
      return item
    },
    [logActivity],
  )

  const updatePengadaan = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        pengadaan: prev.pengadaan.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }))
      if (logInfo) {
        logActivity(
          logInfo.activity || 'Memperbarui pengadaan',
          'Pengadaan',
          logInfo.description || 'Data pengadaan diperbarui.',
        )
      }
    },
    [logActivity],
  )

  const addLaporan = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('lpr') }
      setData((prev) => ({ ...prev, laporan: [item, ...prev.laporan] }))
      logActivity(
        'Menambahkan laporan kegiatan',
        'Laporan Kegiatan',
        `${item.nama} ditambahkan sebagai draft.`,
      )
      return item
    },
    [logActivity],
  )

  const updateLaporan = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        laporan: prev.laporan.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }))
      if (logInfo) {
        logActivity(
          logInfo.activity || 'Memperbarui laporan kegiatan',
          'Laporan Kegiatan',
          logInfo.description || 'Data laporan kegiatan diperbarui.',
        )
      }
    },
    [logActivity],
  )

  const addDokumen = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('dok') }
      setData((prev) => ({ ...prev, dokumen: [item, ...prev.dokumen] }))
      logActivity(
        'Mengunggah dokumen umum',
        'Arsip Dokumen',
        `${item.nama} ditambahkan ke arsip dokumen umum.`,
      )
      return item
    },
    [logActivity],
  )

  const addUser = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('usr') }
      setData((prev) => ({ ...prev, users: [item, ...prev.users] }))
      logActivity(
        'Menambahkan pengguna',
        'Manajemen Pengguna',
        `Akun ${item.name} (${item.email}) ditambahkan.`,
      )
      return item
    },
    [logActivity],
  )

  const updateUser = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        users: prev.users.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }))
      logActivity(
        logInfo?.activity || 'Memperbarui pengguna',
        'Manajemen Pengguna',
        logInfo?.description || `${patch.name || 'Akun pengguna'} diperbarui.`,
      )
    },
    [logActivity],
  )

  const addTransaksi = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('trx') }
      setData((prev) => ({ ...prev, transaksi: [item, ...prev.transaksi] }))
      logActivity(
        'Mencatat transaksi',
        'Keuangan',
        `${item.uraian} sebesar ${new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        }).format(item.jumlah)}.`,
      )
      return item
    },
    [logActivity],
  )

  const updateTransaksi = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        transaksi: prev.transaksi.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }))
      logActivity(
        logInfo?.activity || 'Memperbarui transaksi',
        'Keuangan',
        logInfo?.description || `${patch.uraian || 'Transaksi'} diperbarui.`,
      )
    },
    [logActivity],
  )

  const addPengajuanAnggaran = useCallback(
    (payload) => {
      const item = { ...payload, id: createId('pja') }
      setData((prev) => ({
        ...prev,
        pengajuanAnggaran: [item, ...prev.pengajuanAnggaran],
      }))
      logActivity(
        'Mengajukan permintaan anggaran',
        'Keuangan',
        `${item.keperluan} diajukan oleh ${item.pengaju}.`,
      )
      return item
    },
    [logActivity],
  )

  const updatePengajuanAnggaran = useCallback(
    (id, patch, logInfo) => {
      setData((prev) => ({
        ...prev,
        pengajuanAnggaran: prev.pengajuanAnggaran.map((item) =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }))
      if (logInfo) {
        logActivity(
          logInfo.activity || 'Memperbarui pengajuan anggaran',
          'Keuangan',
          logInfo.description || 'Pengajuan anggaran diperbarui.',
        )
      }
    },
    [logActivity],
  )

  const resetData = useCallback(() => {
    const fresh = createSeedData()
    setData(fresh)
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(fresh))
      window.localStorage.setItem(DATA_VERSION_KEY, DATA_VERSION)
    } catch {
      // Abaikan kegagalan penyimpanan lokal.
    }
    clearAllFiles().catch(() => {})
  }, [])

  const value = useMemo(
    () => ({
      ...data,
      addSurat,
      updateSurat,
      addInventaris,
      updateInventaris,
      addPengadaan,
      updatePengadaan,
      addLaporan,
      updateLaporan,
      addDokumen,
      addUser,
      updateUser,
      addTransaksi,
      updateTransaksi,
      addPengajuanAnggaran,
      updatePengajuanAnggaran,
      logActivity,
      resetData,
    }),
    [
      data,
      addSurat,
      updateSurat,
      addInventaris,
      updateInventaris,
      addPengadaan,
      updatePengadaan,
      addLaporan,
      updateLaporan,
      addDokumen,
      addUser,
      updateUser,
      addTransaksi,
      updateTransaksi,
      addPengajuanAnggaran,
      updatePengajuanAnggaran,
      logActivity,
      resetData,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}
