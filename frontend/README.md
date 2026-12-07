# Portal Satu Pintu UPT Puskesmas Dasuk — Frontend Prototype

Prototipe antarmuka (frontend-only) untuk portal administrasi UPT Puskesmas Dasuk.
Seluruh data bersifat **dummy** dan disimpan di **localStorage** browser — tidak ada
koneksi ke backend Laravel, database, atau API apa pun.

## Teknologi

- React 18 + Vite 5
- JavaScript (JSX)
- Tailwind CSS 3
- React Router 6
- Lucide React (ikon)
- Recharts (grafik)

## Menjalankan Aplikasi

```bash
cd frontend
npm install
npm run dev
```

Buka URL yang tampil di terminal (biasanya `http://localhost:5173`).

Perintah lain:

```bash
npm run build     # build produksi ke folder dist/
npm run preview   # pratinjau hasil build
```

> Catatan: gunakan `npm run dev` biasa. Jika ingin menentukan port secara manual,
> jalankan `npx vite --port 5173` agar argumen tidak salah diparse oleh npm versi baru.

## Akun Demo

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Pegawai | `pegawai` | `pegawai123` |
| Kepala Klaster K1 - Manajemen | `klaster1` | `klaster123` |
| Kepala Klaster K2 - Ibu dan Anak | `klaster2` | `klaster123` |
| Kepala Klaster K3 - Usia Dewasa dan Lansia | `klaster3` | `klaster123` |
| Kepala Klaster K4 - Penyakit Menular | `klaster4` | `klaster123` |
| Kepala Klaster K5 - Lintas Klaster | `klaster5` | `klaster123` |
| Bendahara | `bendahara` | `bendahara123` |
| Kepala Puskesmas | `kepsek` | `kepsek123` |

Halaman login juga menyediakan tombol akun demo dan pemilih klaster K1–K5.

## Modul & Hak Akses

| Modul | Admin | Pegawai | Kepala Klaster | Bendahara | Kepala Puskesmas |
| --- | :-: | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ | ✓ |
| Arsip Surat Penting | – | ✓ (baca) | ✓ | – | ✓ |
| Keuangan | – | – | ✓ | ✓ | ✓ |
| Inventaris | – | – | ✓ | – | ✓ |
| Pengadaan | – | – | ✓ | ✓ | ✓ |
| Laporan Kegiatan | – | ✓ (baca) | ✓ | – | ✓ |
| Arsip Dokumen Umum | – | ✓ (baca) | ✓ | – | ✓ |
| Manajemen Pengguna | ✓ | – | – | – | – |
| Riwayat Aktivitas | ✓ | – | – | – | ✓ |

- **Kepala Klaster** hanya melihat data klasternya sendiri.
- **Kepala Klaster 1 (Manajemen/TU)** melihat seluruh surat untuk pemeriksaan TU.
- **Pegawai** bersifat baca/unduh untuk data yang sudah disetujui.

## Alur Persetujuan Surat

1. Kepala Klaster membuat surat (status **Draft**) lalu mengajukan.
2. Surat masuk ke **Menunggu Pemeriksaan TU** dan diverifikasi oleh Kepala Klaster 1 / Manajemen-TU.
3. Surat diteruskan ke **Menunggu Kepala Puskesmas**.
4. Kepala Puskesmas menyetujui (**Disetujui**) atau mengembalikan (**Perlu Revisi**).
5. Setiap tahap tercatat pada timeline/stepper dan Riwayat Aktivitas.

## Data & Reset

- Kunci penyimpanan: `psp_portal_data_v1` (data) dan `psp_portal_session_v1` (sesi login).
- Data awal (seed) berada di `src/data/seed.js`.
- Tombol **Reset Data Demo** pada menu profil mengembalikan seluruh data ke kondisi awal.

## Struktur Singkat

```
frontend/
├─ src/
│  ├─ components/   # UI, layout, chart, modal per modul
│  ├─ context/      # Auth, Data (localStorage CRUD), Toast
│  ├─ data/         # Seed, akun demo, role, klaster
│  ├─ hooks/        # useAuth, useData, useToast, dll.
│  ├─ layouts/      # AppLayout (sidebar + topbar)
│  ├─ pages/        # Sembilan halaman modul + login + 404
│  ├─ routes/       # Routing, guard role, navigasi
│  └─ utils/        # Format, status, permission, dashboard
├─ index.html
└─ vite.config.js
```

## Batasan Prototipe

- Frontend-only: tidak ada backend, database, autentikasi nyata, atau API.
- Perubahan data hanya tersimpan di browser dan hilang jika localStorage dibersihkan.
- Unduhan dokumen/CSV merupakan simulasi berkas lokal.
- Folder `backend/` (Laravel) tidak diubah dan tidak dipakai oleh prototipe ini.
