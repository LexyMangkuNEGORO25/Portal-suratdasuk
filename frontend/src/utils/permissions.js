import { ROLE_KEYS } from '../data/roles'

export const ALL_ROLES = Object.values(ROLE_KEYS)

export function isRole(user, ...roles) {
  return Boolean(user && roles.includes(user.role))
}

export function isK1(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER && user?.clusterId === 'K1'
}

export function canManageSurat(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER
}

export function canEditSurat(user, surat) {
  if (user?.role !== ROLE_KEYS.KEPALA_KLASTER) return false
  if (user.clusterId === 'K1') return true
  return surat?.clusterId === user.clusterId
}

export function canSubmitSurat(user, surat) {
  return canEditSurat(user, surat) && ['draft', 'revisi'].includes(surat?.status)
}

export function canVerifySurat(user) {
  return isK1(user)
}

export function canApproveSurat(user) {
  return user?.role === ROLE_KEYS.KEPALA_PUSKESMAS
}

export function canViewKeuangan(user) {
  return isRole(user, ROLE_KEYS.BENDAHARA, ROLE_KEYS.KEPALA_PUSKESMAS, ROLE_KEYS.KEPALA_KLASTER)
}

export function canManageKeuangan(user) {
  return user?.role === ROLE_KEYS.BENDAHARA
}

export function canViewTransactions(user) {
  return canViewKeuangan(user)
}

export function canManageInventaris(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER
}

export function canCreatePengadaan(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER
}

export function canVerifyPengadaan(user) {
  return user?.role === ROLE_KEYS.BENDAHARA
}

export function canApprovePengadaan(user) {
  return user?.role === ROLE_KEYS.KEPALA_PUSKESMAS
}

export function canManageLaporan(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER
}

export function canVerifyLaporan(user) {
  return isK1(user)
}

export function canUploadDokumen(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER
}

export function canManageUsers(user) {
  return user?.role === ROLE_KEYS.ADMIN
}

export function canViewActivity(user) {
  return isRole(user, ROLE_KEYS.ADMIN, ROLE_KEYS.KEPALA_PUSKESMAS)
}

export function isReadOnlyPegawai(user) {
  return user?.role === ROLE_KEYS.PEGAWAI
}

export function hasClusterScope(user) {
  return user?.role === ROLE_KEYS.KEPALA_KLASTER && user?.clusterId !== 'K1'
}

export function scopeByCluster(user, items, allForK1 = true) {
  if (!user) return []
  if (user.role === ROLE_KEYS.KEPALA_KLASTER) {
    if (user.clusterId === 'K1' && allForK1) return items
    return items.filter((item) => item.clusterId === user.clusterId)
  }
  return items
}

export function scopeSurat(user, items) {
  if (!user) return []
  if (user.role === ROLE_KEYS.PEGAWAI) return items.filter((item) => item.status === 'disetujui')
  return scopeByCluster(user, items)
}

export function scopeInventaris(user, items) {
  return scopeByCluster(user, items)
}

export function scopePengadaan(user, items) {
  return scopeByCluster(user, items)
}

export function scopeLaporan(user, items) {
  if (user?.role === ROLE_KEYS.PEGAWAI) return items.filter((item) => item.status === 'disetujui')
  return scopeByCluster(user, items)
}

export function scopeDokumen(user, items) {
  return scopeByCluster(user, items)
}

export function scopeTransaksi(user, items) {
  return scopeByCluster(user, items)
}

export function scopeBudgets(user, items) {
  return scopeByCluster(user, items)
}

export function scopePengajuanAnggaran(user, items) {
  return scopeByCluster(user, items)
}

export function scopeLabel(module, user) {
  if (!user) return ''
  if (user.role === ROLE_KEYS.PEGAWAI) {
    if (module === 'surat' || module === 'laporan') return 'Menampilkan data yang telah disetujui.'
    return 'Akses baca dan unduh dokumen.'
  }
  if (user.role === ROLE_KEYS.KEPALA_KLASTER) {
    if (user.clusterId === 'K1') {
      return 'K1 Manajemen/TU memiliki akses lintas klaster untuk pemeriksaan administrasi.'
    }
    return `Menampilkan data klaster ${user.clusterId}.`
  }
  if (user.role === ROLE_KEYS.BENDAHARA) {
    return 'Akses pengelolaan keuangan dan verifikasi pengadaan.'
  }
  if (user.role === ROLE_KEYS.KEPALA_PUSKESMAS) {
    return 'Akses pemantauan dan persetujuan seluruh klaster.'
  }
  if (user.role === ROLE_KEYS.ADMIN) {
    return 'Akses administrasi sistem, pengguna, dan jejak aktivitas.'
  }
  return ''
}
