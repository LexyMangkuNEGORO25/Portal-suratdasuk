export const ROLE_KEYS = {
  ADMIN: 'admin',
  PEGAWAI: 'pegawai',
  KEPALA_KLASTER: 'kepala_klaster',
  BENDAHARA: 'bendahara',
  KEPALA_PUSKESMAS: 'kepala_puskesmas',
}

export const ROLE_DEFINITIONS = {
  admin: {
    key: 'admin',
    label: 'Admin',
    shortLabel: 'Admin',
    description: 'Administrasi sistem, pengguna, role, dan jejak aktivitas.',
    color: 'slate',
    permissions: [
      'Dashboard sistem',
      'Manajemen pengguna',
      'Manajemen role dan permission',
      'Riwayat aktivitas sistem',
      'Tidak memiliki kewenangan operasional keuangan secara default',
    ],
  },
  pegawai: {
    key: 'pegawai',
    label: 'Pegawai',
    shortLabel: 'Pegawai',
    description: 'Membaca dan mengunduh dokumen yang diizinkan.',
    color: 'sky',
    permissions: [
      'Melihat dokumen yang diizinkan',
      'Mengunduh dokumen',
      'Melihat informasi umum',
    ],
  },
  kepala_klaster: {
    key: 'kepala_klaster',
    label: 'Kepala Klaster',
    shortLabel: 'Kepala Klaster',
    description: 'Mengelola administrasi dan layanan pada klaster terkait.',
    color: 'blue',
    permissions: [
      'Mengelola arsip surat',
      'Mengelola inventaris',
      'Mengajukan pengadaan',
      'Mengelola laporan kegiatan',
      'Mengelola dokumen umum sesuai kewenangan',
      'Kepala Klaster 1 menjalankan fungsi Manajemen/TU',
    ],
  },
  bendahara: {
    key: 'bendahara',
    label: 'Bendahara',
    shortLabel: 'Bendahara',
    description: 'Mengelola anggaran, transaksi, realisasi, dan bukti keuangan.',
    color: 'emerald',
    permissions: [
      'Mengelola anggaran',
      'Mengelola transaksi',
      'Mengelola realisasi',
      'Mengelola bukti dan laporan keuangan',
    ],
  },
  kepala_puskesmas: {
    key: 'kepala_puskesmas',
    label: 'Kepala Puskesmas',
    shortLabel: 'Kepala Puskesmas',
    description: 'Memantau seluruh modul dan melakukan persetujuan.',
    color: 'indigo',
    permissions: [
      'Memantau seluruh modul',
      'Melihat seluruh laporan',
      'Melakukan persetujuan sesuai kewenangan',
      'Melihat riwayat aktivitas',
    ],
  },
}

export const ROLE_OPTIONS = Object.values(ROLE_DEFINITIONS)

export function getRoleLabel(role) {
  return ROLE_DEFINITIONS[role]?.label || role
}

export function getRoleDescription(role) {
  return ROLE_DEFINITIONS[role]?.description || ''
}
