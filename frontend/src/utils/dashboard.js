import { formatDate, formatDateTime, formatRelativeTime, percentage } from './format'

export function getBudgetRows(budgets, transaksi) {
  return budgets.map((budget) => {
    const clusterTransactions = transaksi.filter(
      (trx) => trx.clusterId === budget.clusterId && trx.status === 'dicairkan',
    )
    const realisasi = clusterTransactions.reduce((sum, trx) => sum + Number(trx.jumlah || 0), 0)
    return {
      ...budget,
      realisasi,
      sisa: Math.max(Number(budget.pagu) - realisasi, 0),
      persentase: percentage(realisasi, budget.pagu),
    }
  })
}

export function getBudgetSummary(budgets, transaksi) {
  const rows = getBudgetRows(budgets, transaksi)
  const pagu = rows.reduce((sum, row) => sum + Number(row.pagu || 0), 0)
  const realisasi = rows.reduce((sum, row) => sum + Number(row.realisasi || 0), 0)
  const pending = transaksi
    .filter((trx) => trx.status === 'menunggu')
    .reduce((sum, trx) => sum + Number(trx.jumlah || 0), 0)
  return {
    rows,
    pagu,
    realisasi,
    pending,
    sisa: Math.max(pagu - realisasi, 0),
    persentase: percentage(realisasi, pagu),
  }
}

export function buildSuratTimeline(surat) {
  const status = surat?.status || 'draft'
  const approved = status === 'disetujui'
  const atKepala = ['menunggu_kepala', 'disetujui'].includes(status)
  const revision = status === 'revisi'

  const steps = [
    {
      key: 'pengajuan',
      title: 'Pengajuan Kepala Klaster',
      description: 'Surat disusun dan diajukan oleh kepala klaster.',
      state: status === 'draft' ? 'active' : 'done',
      date:
        surat?.riwayat?.find((item) => item.status === 'menunggu_tu')?.at ||
        surat?.riwayat?.[0]?.at,
    },
    {
      key: 'manajemen',
      title: 'Pemeriksaan Manajemen/TU',
      description: 'Kepala Klaster 1 memeriksa kelengkapan dan kesesuaian surat.',
      state: revision
        ? 'revision'
        : atKepala
          ? 'done'
          : status === 'menunggu_tu'
            ? 'active'
            : 'waiting',
      date: surat?.riwayat?.find((item) => item.status === 'menunggu_kepala')?.at,
    },
    {
      key: 'kepala',
      title: 'Persetujuan Kepala Puskesmas',
      description: 'Kepala Puskesmas memberikan keputusan akhir.',
      state: approved ? 'done' : status === 'menunggu_kepala' ? 'active' : revision ? 'revision' : 'waiting',
      date: surat?.riwayat?.find((item) => item.status === 'disetujui')?.at,
    },
  ]

  return { steps, revision }
}

export function pengadaanTimeline(item) {
  const status = item?.status
  return [
    {
      title: 'Pengajuan kebutuhan',
      description: `${item?.pengaju || '-'} • ${item?.clusterId || '-'}`,
      state: status ? 'done' : 'waiting',
      date: item?.tanggal,
    },
    {
      title: 'Verifikasi Bendahara',
      description: 'Pemeriksaan kelengkapan anggaran dan dokumen pendukung.',
      state: ['diverifikasi', 'disetujui', 'ditolak'].includes(status)
        ? 'done'
        : status === 'diajukan'
          ? 'active'
          : 'waiting',
    },
    {
      title: status === 'ditolak' ? 'Pengajuan ditolak' : 'Persetujuan Kepala Puskesmas',
      description:
        status === 'ditolak'
          ? item?.catatan || 'Pengajuan tidak dapat dilanjutkan.'
          : 'Keputusan akhir atas pengajuan pengadaan.',
      state:
        status === 'disetujui'
          ? 'done'
          : status === 'ditolak'
            ? 'revision'
            : status === 'diverifikasi'
              ? 'active'
              : 'waiting',
    },
  ]
}

export function formatTaskDate(value) {
  return formatDate(value)
}

export function getDashboardTasks(user, data) {
  if (!user) return []
  const tasks = []
  const role = user.role
  const clusterId = user.clusterId

  if (role === 'kepala_klaster') {
    const isTU = clusterId === 'K1'
    const suratMenungguTU = isTU
      ? data.surat.filter((item) => item.status === 'menunggu_tu')
      : []
    const suratMenungguKepala = data.surat.filter((item) => item.status === 'menunggu_kepala')
    const suratSendiri = data.surat.filter(
      (item) =>
        item.clusterId === clusterId &&
        ['draft', 'revisi'].includes(item.status),
    )
    const laporanMenunggu = isTU
      ? data.laporan.filter((item) => item.status === 'menunggu_verifikasi')
      : []
    const laporanSendiri = data.laporan.filter(
      (item) => item.clusterId === clusterId && ['draft', 'revisi'].includes(item.status),
    )

    if (isTU && suratMenungguTU.length) {
      tasks.push({
        id: 'task-surat-tu',
        kind: 'surat',
        title: `${suratMenungguTU.length} surat menunggu pemeriksaan TU`,
        meta: 'Periksa kelengkapan sebelum diteruskan ke Kepala Puskesmas.',
        path: '/arsip-surat',
        priority: 'high',
      })
    }
    if (isTU && suratMenungguKepala.length) {
      tasks.push({
        id: 'task-surat-kepala',
        kind: 'surat',
        title: `${suratMenungguKepala.length} surat di meja Kepala Puskesmas`,
        meta: 'Pantau proses persetujuan surat yang telah diperiksa.',
        path: '/arsip-surat',
      })
    }
    if (suratSendiri.length) {
      tasks.push({
        id: 'task-surat-sendiri',
        kind: 'surat',
        title: `${suratSendiri.length} surat perlu dilengkapi`,
        meta: 'Lanjutkan draft atau perbaiki surat yang diminta revisi.',
        path: '/arsip-surat',
        priority: 'high',
      })
    }
    if (laporanMenunggu.length) {
      tasks.push({
        id: 'task-laporan-tu',
        kind: 'laporan',
        title: `${laporanMenunggu.length} laporan menunggu verifikasi`,
        meta: 'Verifikasi laporan kegiatan dari klaster.',
        path: '/laporan-kegiatan',
      })
    }
    if (laporanSendiri.length) {
      tasks.push({
        id: 'task-laporan-sendiri',
        kind: 'laporan',
        title: `${laporanSendiri.length} laporan belum dikirim`,
        meta: 'Lengkapi dan kirim laporan kegiatan klaster Anda.',
        path: '/laporan-kegiatan',
      })
    }
    return tasks.slice(0, 5)
  }

  if (role === 'kepala_puskesmas') {
    const surat = data.surat.filter((item) => item.status === 'menunggu_kepala')
    const pengadaan = data.pengadaan.filter((item) => item.status === 'diverifikasi')
    const anggaran = data.pengajuanAnggaran.filter((item) => item.status === 'menunggu')
    if (surat.length) {
      tasks.push({
        id: 'task-kepsek-surat',
        kind: 'surat',
        title: `${surat.length} surat menunggu persetujuan`,
        meta: 'Beri persetujuan atau catatan revisi.',
        path: '/arsip-surat',
        priority: 'high',
      })
    }
    if (pengadaan.length) {
      tasks.push({
        id: 'task-kepsek-pengadaan',
        kind: 'pengadaan',
        title: `${pengadaan.length} pengadaan menunggu keputusan`,
        meta: 'Pengajuan telah diverifikasi oleh bendahara.',
        path: '/pengadaan',
        priority: 'high',
      })
    }
    if (anggaran.length) {
      tasks.push({
        id: 'task-kepsek-anggaran',
        kind: 'keuangan',
        title: `${anggaran.length} permintaan anggaran diproses`,
        meta: 'Pantau proses verifikasi bendahara.',
        path: '/keuangan',
      })
    }
    return tasks
  }

  if (role === 'bendahara') {
    const pengajuan = data.pengajuanAnggaran.filter((item) => item.status === 'menunggu')
    const pengadaan = data.pengadaan.filter((item) => item.status === 'diajukan')
    if (pengajuan.length) {
      tasks.push({
        id: 'task-bendahara-anggaran',
        kind: 'keuangan',
        title: `${pengajuan.length} permintaan anggaran menunggu`,
        meta: 'Verifikasi ketersediaan pagu dan kelengkapan usulan.',
        path: '/keuangan',
        priority: 'high',
      })
    }
    if (pengadaan.length) {
      tasks.push({
        id: 'task-bendahara-pengadaan',
        kind: 'pengadaan',
        title: `${pengadaan.length} pengadaan menunggu verifikasi`,
        meta: 'Periksa kesesuaian anggaran pengajuan pengadaan.',
        path: '/pengadaan',
        priority: 'high',
      })
    }
    const menungguPencairan = data.transaksi.filter((item) => item.status === 'menunggu')
    if (menungguPencairan.length) {
      tasks.push({
        id: 'task-bendahara-transaksi',
        kind: 'keuangan',
        title: `${menungguPencairan.length} transaksi belum dicairkan`,
        meta: 'Lengkapi bukti dan proses pencairan.',
        path: '/keuangan',
      })
    }
    return tasks
  }

  if (role === 'admin') {
    const nonaktif = data.users.filter((item) => item.status === 'nonaktif')
    if (nonaktif.length) {
      tasks.push({
        id: 'task-admin-nonaktif',
        kind: 'pengguna',
        title: `${nonaktif.length} akun nonaktif`,
        meta: 'Tinjau kembali status akun pengguna.',
        path: '/manajemen-pengguna',
      })
    }
    if (data.aktivitas.length) {
      tasks.push({
        id: 'task-admin-aktivitas',
        kind: 'aktivitas',
        title: 'Jejak aktivitas sistem tersedia',
        meta: 'Audit aktivitas terbaru seluruh pengguna.',
        path: '/riwayat-aktivitas',
      })
    }
    return tasks
  }

  if (role === 'pegawai') {
    const suratBaru = data.surat.filter((item) => item.status === 'disetujui')
    if (suratBaru.length) {
      tasks.push({
        id: 'task-pegawai-surat',
        kind: 'surat',
        title: `${suratBaru.length} surat telah disetujui`,
        meta: 'Surat tersedia untuk dibaca dan diunduh.',
        path: '/arsip-surat',
      })
    }
    if (data.dokumen.length) {
      tasks.push({
        id: 'task-pegawai-dokumen',
        kind: 'dokumen',
        title: `${data.dokumen.length} dokumen umum tersedia`,
        meta: 'Telusuri SOP, panduan, dan dokumen pendukung lainnya.',
        path: '/arsip-dokumen',
      })
    }
    return tasks
  }

  return tasks
}

export function timeLabel(value) {
  return formatRelativeTime(value)
}

export function detailTimeLabel(value) {
  return formatDateTime(value)
}
