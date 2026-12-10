// Kondisi awal aplikasi: seluruh modul dimulai tanpa data operasional.
// Data master (role dan klaster) tetap berasal dari modul data masing-masing.
export function createSeedData() {
  return {
    users: [],
    budgets: [],
    surat: [],
    inventaris: [],
    pengadaan: [],
    laporan: [],
    dokumen: [],
    transaksi: [],
    pengajuanAnggaran: [],
    aktivitas: [],
  }
}
