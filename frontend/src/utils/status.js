export const STATUS_META = {
  draft: { label: 'Draft', tone: 'slate' },
  menunggu_tu: { label: 'Menunggu Pemeriksaan TU', tone: 'amber' },
  menunggu_kepala: { label: 'Menunggu Kepala Puskesmas', tone: 'blue' },
  disetujui: { label: 'Disetujui', tone: 'green' },
  revisi: { label: 'Perlu Revisi', tone: 'red' },
  diajukan: { label: 'Diajukan', tone: 'blue' },
  diverifikasi: { label: 'Diverifikasi', tone: 'purple' },
  ditolak: { label: 'Ditolak', tone: 'red' },
  menunggu_verifikasi: { label: 'Menunggu Verifikasi', tone: 'amber' },
  menunggu: { label: 'Menunggu', tone: 'amber' },
  dicairkan: { label: 'Dicairkan', tone: 'green' },
  aktif: { label: 'Aktif', tone: 'green' },
  nonaktif: { label: 'Nonaktif', tone: 'slate' },
  baik: { label: 'Baik', tone: 'green' },
  rusak_ringan: { label: 'Rusak Ringan', tone: 'amber' },
  rusak_berat: { label: 'Rusak Berat', tone: 'red' },
  selesai: { label: 'Selesai', tone: 'emerald' },
}

export const TONE_CLASSES = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  orange: 'bg-orange-50 text-orange-700 ring-orange-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  purple: 'bg-purple-50 text-purple-700 ring-purple-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
}

export function getStatusMeta(status) {
  return (
    STATUS_META[status] || {
      label: String(status || '-')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
      tone: 'slate',
    }
  )
}

export const KATEGORI_SURAT = [
  'Undangan',
  'Pemberitahuan',
  'Permohonan',
  'Laporan',
  'Surat Tugas',
  'Nota Dinas',
]

export const JENIS_SURAT = [
  'Surat Masuk',
  'Surat Keluar',
  'Surat Undangan',
  'Nota Dinas',
  'Surat Tugas',
  'Surat Edaran',
]

export const KATEGORI_INVENTARIS = [
  'Elektronik',
  'Perabot',
  'Alat Kesehatan',
  'Kendaraan',
  'Habis Pakai',
]

export const KATEGORI_DOKUMEN = [
  'SOP',
  'Panduan',
  'SK',
  'Laporan',
  'Formulir',
  'Materi',
  'Akreditasi',
  'Rencana Kerja',
]

export const KATEGORI_TRANSAKSI = [
  'Belanja Obat',
  'Honorarium',
  'Kegiatan',
  'Pemeliharaan',
  'Operasional',
  'Alat Kesehatan',
  'Jasa Layanan',
]

export const KONDISI_OPTIONS = [
  { value: 'baik', label: 'Baik' },
  { value: 'rusak_ringan', label: 'Rusak Ringan' },
  { value: 'rusak_berat', label: 'Rusak Berat' },
]

export const PRIORITAS_OPTIONS = ['Tinggi', 'Sedang', 'Rendah']
