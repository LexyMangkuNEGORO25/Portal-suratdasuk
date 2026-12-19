import {
  Archive,
  Activity,
  Building2,
  FileStack,
  FolderOpen,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Users,
} from 'lucide-react'

export const NAV_SECTIONS = [
  {
    label: 'Utama',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        roles: ['admin', 'pegawai', 'kepala_klaster', 'bendahara', 'kepala_puskesmas'],
        description: 'Ringkasan operasional dan tindak lanjut.',
      },
    ],
  },
  {
    label: 'Administrasi',
    items: [
      {
        id: 'surat',
        label: 'Arsip Surat Penting',
        path: '/arsip-surat',
        icon: Archive,
        roles: ['pegawai', 'kepala_klaster', 'kepala_puskesmas'],
        description: 'Surat dinas dan alur persetujuannya.',
      },
      {
        id: 'dokumen',
        label: 'Arsip Dokumen Umum',
        path: '/arsip-dokumen',
        icon: FolderOpen,
        roles: ['pegawai', 'kepala_klaster', 'bendahara', 'kepala_puskesmas'],
        description: 'SOP, panduan, dan dokumen pendukung.',
      },
      {
        id: 'shared_dokumen',
        label: 'Arsip Dokumen Bersama',
        path: '/arsip-dokumen-bersama',
        icon: FolderOpen,
        roles: ['admin', 'kepala_klaster'],
        description: 'Arsip dokumen bersama antar-klaster.',
      },
    ],
  },
  {
    label: 'Operasional',
    items: [
      {
        id: 'keuangan',
        label: 'Keuangan',
        path: '/keuangan',
        icon: ReceiptText,
        roles: ['kepala_klaster', 'bendahara', 'kepala_puskesmas'],
        description: 'Anggaran, transaksi, dan realisasi.',
      },
      {
        id: 'inventaris',
        label: 'Inventaris',
        path: '/inventaris',
        icon: Package,
        roles: ['kepala_klaster', 'kepala_puskesmas'],
        description: 'Aset dan barang milik puskesmas.',
      },
      {
        id: 'pengadaan',
        label: 'Pengadaan',
        path: '/pengadaan',
        icon: ShoppingCart,
        roles: ['kepala_klaster', 'bendahara', 'kepala_puskesmas'],
        description: 'Pengajuan dan persetujuan pengadaan.',
      },
      {
        id: 'laporan',
        label: 'Laporan Kegiatan',
        path: '/laporan-kegiatan',
        icon: FileStack,
        roles: ['pegawai', 'kepala_klaster', 'kepala_puskesmas'],
        description: 'Pelaksanaan kegiatan per klaster.',
      },
    ],
  },
  {
    label: 'Sistem',
    items: [
      {
        id: 'pengguna',
        label: 'Manajemen Pengguna',
        path: '/manajemen-pengguna',
        icon: Users,
        roles: ['admin'],
        description: 'Akun, role, dan hak akses.',
      },
      {
        id: 'aktivitas',
        label: 'Riwayat Aktivitas',
        path: '/riwayat-aktivitas',
        icon: Activity,
        roles: ['admin', 'kepala_puskesmas'],
        description: 'Jejak audit aktivitas pengguna.',
      },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items)

export function getNavigationForRole(role) {
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(role)),
  })).filter((section) => section.items.length > 0)
}

export function canRoleAccessPath(role, pathname) {
  const item = ALL_NAV_ITEMS.find((nav) => pathname === nav.path || pathname.startsWith(`${nav.path}/`))
  return item ? item.roles.includes(role) : true
}

export function getRouteTitle(pathname) {
  const item = ALL_NAV_ITEMS.find((nav) => pathname === nav.path || pathname.startsWith(`${nav.path}/`))
  return item?.label || 'Portal Satu Pintu'
}

export function getRouteDescription(pathname) {
  const item = ALL_NAV_ITEMS.find((nav) => pathname === nav.path || pathname.startsWith(`${nav.path}/`))
  return item?.description || ''
}

export const ROLE_HOME = '/dashboard'

export const ROLE_BADGE_ICON = {
  admin: Building2,
  pegawai: Users,
  kepala_klaster: Archive,
  bendahara: ReceiptText,
  kepala_puskesmas: Building2,
}
