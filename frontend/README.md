# Portal Satu Pintu UPT Puskesmas Dasuk — Frontend

Antarmuka React untuk portal administrasi UPT Puskesmas Dasuk. Autentikasi menggunakan
API Laravel Sanctum dengan email dan password akun yang terdaftar di database.

Data modul dimulai dalam kondisi **kosong**. Data operasional yang ditambahkan melalui
antarmuka disimpan di penyimpanan lokal browser sampai integrasi API modul tersedia.

## Teknologi

- React 18 + Vite 5
- JavaScript (JSX)
- Tailwind CSS 3
- React Router 6
- Lucide React (ikon)
- Recharts (grafik)
- Native Fetch + Bearer Token

## Menjalankan Aplikasi

Backend Laravel:

```bash
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Vite meneruskan request `/api` ke
`http://127.0.0.1:8000`.

Perintah lain:

```bash
npm run build     # build produksi ke folder dist/
npm run preview   # pratinjau hasil build
```

## Login

- Gunakan email dan password akun yang terdaftar pada database Laravel.
- Tidak ada akun demo lokal atau pencarian kredensial di frontend.
- Token API disimpan di `localStorage` dengan kunci `psp_api_token`.
- Sesi pengguna divalidasi melalui `GET /api/me` saat aplikasi dibuka.
- Hubungi Admin apabila belum memiliki akses.

## Modul & Hak Akses

| Modul | Admin | Pegawai | Kepala Klaster | Bendahara | Kepala Puskesmas |
| --- | :-: | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| Arsip Surat Penting | — | ✓ (baca) | ✓ | — | ✓ |
| Keuangan | — | — | ✓ | ✓ | ✓ |
| Inventaris | — | — | ✓ | — | ✓ |
| Pengadaan | — | — | ✓ | ✓ | ✓ |
| Laporan Kegiatan | — | ✓ (baca) | ✓ | — | ✓ |
| Arsip Dokumen Umum | — | ✓ (baca) | ✓ | — | ✓ |
| Manajemen Pengguna | ✓ | — | — | — | — |
| Riwayat Aktivitas | ✓ | — | — | — | ✓ |

- **Kepala Klaster** hanya melihat data klasternya sendiri.
- **Kepala Klaster 1 (Manajemen/TU)** memiliki akses lintas klaster terbatas untuk
  pemeriksaan surat, verifikasi laporan, dan arsip dokumen umum.
- **Pegawai** bersifat baca/unduh untuk data yang sudah disetujui.

## Alur Persetujuan Surat

1. Kepala Klaster membuat surat (status **Draft**) lalu mengajukan.
2. Surat masuk ke **Menunggu Pemeriksaan TU** dan diverifikasi oleh Kepala Klaster 1 /
   Manajemen-TU.
3. Surat diteruskan ke **Menunggu Kepala Puskesmas**.
4. Kepala Puskesmas menyetujui (**Disetujui**) atau mengembalikan (**Perlu Revisi**).
5. Setiap tahap tercatat pada timeline/stepper dan Riwayat Aktivitas.

## Data & Reset

- Data modul: `psp_portal_data_v1` (dimulai kosong).
- Sesi pengguna: `psp_portal_session_v1`.
- Token API: `psp_api_token`.
- Versi data: `psp_portal_data_version`.
- Data lama dari versi demonstrasi dibersihkan satu kali saat aplikasi versi ini dibuka.
- Tombol **Reset Data** pada menu profil mengembalikan seluruh data modul ke kondisi kosong.

## Struktur Singkat

```text
frontend/
├─ src/
│  ├─ components/   # UI, layout, chart, modal per modul
│  ├─ context/      # Auth, Data (localStorage CRUD), Toast
│  ├─ data/         # Seed kosong, role, klaster
│  ├─ hooks/        # useAuth, useData, useToast, dll.
│  ├─ layouts/      # AppLayout (sidebar + topbar)
│  ├─ lib/          # API client (fetch + Bearer Token)
│  ├─ pages/        # Halaman modul, login, 404
│  ├─ routes/       # Routing, guard role, navigasi
│  └─ utils/        # Format, status, permission, dashboard
├─ index.html
└─ vite.config.js
```

## Batasan Saat Ini

- Login dan sesi terhubung ke backend Laravel melalui Sanctum.
- Modul operasional masih menggunakan penyimpanan lokal browser dan belum terhubung ke
  API modul Laravel.
- Unduhan dokumen/CSV merupakan berkas simulasi lokal.
