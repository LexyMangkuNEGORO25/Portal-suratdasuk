# Acuan Workflow Portal Satu Pintu UPT Puskesmas Dasuk

> **Status:** Baseline implementasi v1.0 — berlaku sebagai acuan kerja tim pengembang.
> **Tanggal:** 9 Desember 2026
> **Ruang lingkup:** role, hak akses, routing verifikasi surat, dan transisi status modul Surat, Pengadaan, Laporan Kegiatan, serta Keuangan.
> **Aturan perubahan:** setiap perubahan role, jalur, atau status wajib melalui change request dan menambah versi dokumen ini.

Dokumen ini menetapkan aturan final untuk dua perbedaan yang sebelumnya terlihat antara spesifikasi dan prototipe:

1. **Verifikasi surat:** tidak semua surat harus melewati TU. Jalur ditentukan oleh jenis/jalur surat.
2. **Admin/KTU:** Admin teknis adalah role tersendiri; KTU bukan role baru, melainkan **Kepala Klaster 1 (K1) yang menjalankan fungsi Manajemen/TU**.

---

## 1. Ringkasan keputusan

| No | Keputusan | Status |
| --- | --- | --- |
| D1 | Surat umum wajib melewati TU. Surat Tugas/SDM boleh langsung ke Kepala Puskesmas atau melalui TU. Surat Pengadaan wajib melewati Bendahara; TU bersifat opsional. | Ditetapkan |
| D2 | Admin teknis terpisah dari KTU. Tidak ada role `ktu`. KTU = role `kepala_klaster` dengan `clusterId = K1`. | Ditetapkan |
| D3 | Kepala Klaster 1 memiliki kewenangan lintas klaster **hanya** untuk verifikasi surat, verifikasi laporan, dan pengelolaan arsip dokumen umum. | Ditetapkan |
| D4 | Satu pengguna hanya memiliki satu role pada baseline. Multi-role tidak diizinkan. | Ditetapkan |
| D5 | Verifikasi/approval tidak boleh dilakukan oleh pembuat dokumen yang sama. Khusus surat K1, jika tidak ada verifikator TU lain, surat langsung ke Kepala Puskesmas. | Ditetapkan |
| D6 | Revisi dikembalikan ke tahap yang meminta revisi, bukan selalu kembali ke TU. | Ditetapkan |

---

## 2. Definisi role

| Role | Kode | Scope data | Fungsi utama | Boleh melakukan approval? |
| --- | --- | --- | --- | --- |
| Admin | `admin` | Sistem | Administrasi pengguna, role/permission, master data, audit, konfigurasi. | Tidak |
| Pegawai | `pegawai` | Data yang sudah disetujui | Baca/unduh surat dan laporan yang sudah disetujui, baca/unduh dokumen umum. | Tidak |
| Kepala Klaster K2–K5 | `kepala_klaster` + `clusterId = K2..K5` | Klaster sendiri | Menyusun surat, mengajukan pengadaan/anggaran, mengelola inventaris, laporan, dan dokumen klaster. | Tidak |
| Kepala Klaster 1 / TU | `kepala_klaster` + `clusterId = K1` | K1 + lintas klaster terbatas | Menjalankan fungsi Manajemen/TU: verifikasi administrasi surat, verifikasi laporan, pengelolaan arsip dokumen umum. | Tidak untuk surat/pengadaan; verifikasi laporan bukan approval akhir |
| Bendahara | `bendahara` | Lintas klaster | Mengelola keuangan, memverifikasi anggaran pengadaan, memutuskan permintaan anggaran. | Verifikasi pengadaan + keputusan anggaran |
| Kepala Puskesmas | `kepala_puskesmas` | Lintas klaster | Monitoring seluruh modul, persetujuan akhir surat dan pengadaan. | Ya |

### 2.1 Admin bukan KTU

- Admin **tidak** memiliki kewenangan operasional: tidak boleh membuat, memverifikasi, menyetujui, atau menandatangani surat/laporan/pengadaan.
- Admin **tidak** boleh menggantikan KTU, Bendahara, atau Kepala Puskesmas.
- Admin hanya mengelola akun, role, permission, master data, dan membaca audit log.
- Akun Admin tidak terikat klaster (`clusterId = null`).

### 2.2 KTU adalah K1, bukan role terpisah

- KTU/Manajemen/TU adalah **fungsi jabatan**, bukan role sistem.
- Akun KTU menggunakan role `kepala_klaster` dengan `clusterId = K1`.
- Tidak ada role `ktu`, `tu`, atau `manajemen` pada baseline.
- Jika kelak TU membutuhkan akun staf dengan kewenangan lebih sempit, itu adalah role baru dan harus melalui change request. Baseline tidak membukanya.

### 2.3 Fungsi khusus Kepala Klaster 1 (TU)

K1 memiliki kewenangan tambahan berikut:

1. Melihat **seluruh surat** dari semua klaster.
2. Melakukan **verifikasi TU** (`surat.verify`) atas surat dari klaster lain yang memang mewajibkan/memilih jalur TU.
3. Melihat **seluruh laporan kegiatan** dan melakukan verifikasi laporan dari K2–K5.
4. Melihat dan mengelola **seluruh arsip dokumen umum** sebagai pengelola arsip pusat.
5. Tetap mengelola surat, inventaris, pengadaan, keuangan, dan dokumen milik K1 sesuai scope K1.

K1 **tidak boleh**:

- menyetujui surat secara final (hanya Kepala Puskesmas),
- memverifikasi anggaran pengadaan (hanya Bendahara),
- menyetujui pengadaan (hanya Kepala Puskesmas),
- mencatat/mencairkan transaksi keuangan (hanya Bendahara),
- memverifikasi surat/laporan yang ia buat sendiri,
- mengedit konten surat/laporan milik klaster lain.

---

## 3. Keputusan 1 — Routing verifikasi surat

### 3.1 Prinsip

Verifikasi surat **tidak lagi satu jalur untuk semua surat**. Jalur ditentukan oleh field `route` pada surat:

| Route | Contoh | TU | Bendahara | Kepala Puskesmas | Default |
| --- | --- | --- | --- | --- | --- |
| `umum` | Undangan, Pemberitahuan, Permohonan, Laporan, Nota Dinas, Surat Edaran | **Wajib** | — | Wajib | TU → Kepala |
| `tugas_sdm` | Surat Tugas, surat kepegawaian/SDM | **Opsional** (default: tidak) | — | Wajib | Langsung ke Kepala |
| `pengadaan` | Surat/nota dinas pengadaan, permohonan yang terkait pengadaan | **Opsional** (default: ya) | **Wajib** | Wajib | TU → Bendahara → Kepala |
| `surat_masuk` | Surat masuk dari instansi eksternal | — | — | — | Registrasi/arsip TU, tanpa approval |

Catatan:

- **TU wajib** pada route `umum` tidak dapat dimatikan.
- **Bendahara wajib** pada route `pengadaan` tidak dapat dimatikan.
- TU pada route `tugas_sdm` dan `pengadaan` bersifat opsional dan disimpan sebagai field `requiresTu`.
- Default `tugas_sdm = false` dan `pengadaan = true` adalah **kebijakan awal**, bukan bagian dari state machine. Perubahan default tidak boleh mengubah diagram transisi.
- Route `pengadaan` di sini adalah **surat**. Modul Pengadaan memiliki state machine sendiri (lihat bagian 6.1); modul tersebut tidak melewati TU.

### 3.2 Aturan penentuan route

1. Route ditentukan saat surat dibuat dan tidak boleh diubah setelah diajukan.
2. Untuk `umum`, sistem memaksa `requiresTu = true`.
3. Untuk `pengadaan`, sistem memaksa `requiresBendahara = true`.
4. Untuk `tugas_sdm` dan `pengadaan`, pembuat boleh mengubah `requiresTu` sebelum submit dengan alasan yang dicatat.
5. Jika surat terhubung ke data pengadaan (`procurementId`), route minimal adalah `pengadaan`.
6. Surat masuk tidak menggunakan alur persetujuan; TU mencatat dan mengarsipkan.

### 3.3 Larangan self-verification

- Verifikator tidak boleh sama dengan pembuat dokumen (`created_by`).
- Jika K1 membuat surat dan tidak ada akun TU lain, `requiresTu` untuk surat tersebut **dipaksa false** dan surat langsung ke Kepala Puskesmas.
- Aturan yang sama berlaku untuk laporan: laporan yang dibuat K1 diverifikasi oleh Kepala Puskesmas, bukan oleh K1 sendiri.

### 3.4 State machine surat

Status resmi:

- `draft`
- `menunggu_tu`
- `menunggu_bendahara`
- `menunggu_kepala`
- `revisi`
- `disetujui`

Tidak ada status `ditolak` untuk surat. Penolakan administratif diwakili oleh `revisi`. Pembatalan surat di luar baseline.

```mermaid
stateDiagram-v2
    [*] --> draft

    draft --> menunggu_tu: Ajukan (requiresTu=true)
    draft --> menunggu_bendahara: Ajukan (requiresTu=false, requiresBendahara=true)
    draft --> menunggu_kepala: Ajukan (requiresTu=false, requiresBendahara=false)

    menunggu_tu --> menunggu_bendahara: Verifikasi TU (requiresBendahara=true)
    menunggu_tu --> menunggu_kepala: Verifikasi TU (requiresBendahara=false)

    menunggu_bendahara --> menunggu_kepala: Verifikasi Bendahara

    menunggu_tu --> revisi: Minta revisi (stage=tu)
    menunggu_bendahara --> revisi: Minta revisi (stage=bendahara)
    menunggu_kepala --> revisi: Minta revisi (stage=kepala)

    revisi --> menunggu_tu: Kirim ulang (revisionStage=tu)
    revisi --> menunggu_bendahara: Kirim ulang (revisionStage=bendahara)
    revisi --> menunggu_kepala: Kirim ulang (revisionStage=kepala)

    menunggu_kepala --> disetujui: Setujui
    disetujui --> [*]
```

### 3.5 Tabel transisi dan kewenangan

| Dari | Aksi | Aktor | Ke | Syarat |
| --- | --- | --- | --- | --- |
| — | Buat surat keluar | Kepala Klaster | `draft` | Klaster sendiri; K1 hanya untuk K1 |
| — | Registrasi surat masuk | K1/TU | `diarsipkan` | Boleh untuk klaster mana pun; tidak melalui approval |
| `draft` / `revisi` | Ajukan | Pembuat (`created_by`) | `menunggu_tu` / `menunggu_bendahara` / `menunggu_kepala` | Route dan `requiresTu` sudah final; lampiran lengkap |
| `menunggu_tu` | Verifikasi TU | K1, bukan pembuat | `menunggu_bendahara` / `menunggu_kepala` | Surat berasal dari klaster lain atau pembuat bukan K1 |
| `menunggu_tu` | Minta revisi | K1, bukan pembuat | `revisi` | Catatan wajib |
| `menunggu_bendahara` | Verifikasi anggaran | Bendahara | `menunggu_kepala` | Route `pengadaan`; dokumen anggaran lengkap |
| `menunggu_bendahara` | Minta revisi | Bendahara | `revisi` | Catatan wajib |
| `menunggu_kepala` | Setujui | Kepala Puskesmas | `disetujui` | Surat sudah melewati semua tahap wajib |
| `menunggu_kepala` | Minta revisi | Kepala Puskesmas | `revisi` | Catatan wajib |
| `revisi` | Kirim ulang | Pembuat | Stage sesuai `revisionStage` | Perubahan material sudah diperbaiki |
| `draft` | Hapus | Pembuat | — | Belum pernah diajukan |

### 3.6 Aturan revisi dan resubmisi

- `revisionStage` menyimpan tahap yang meminta revisi: `tu`, `bendahara`, atau `kepala`.
- Resubmisi kembali ke tahap tersebut, bukan selalu ke TU.
- Jika `revisionStage = tu` tetapi `requiresTu` sudah tidak berlaku, sistem melanjutkan ke tahap berikutnya.
- Catatan revisi wajib diisi.
- Perubahan material setelah verifikasi (`nomor`, `jenisSurat`, `route`, `clusterId`, atau lampiran) membatalkan verifikasi sebelumnya dan mengembalikan surat ke tahap wajib pertama.
- Hanya pembuat yang boleh mengedit konten surat pada status `draft` atau `revisi`. K1 tidak boleh mengedit konten surat milik klaster lain.

### 3.7 Surat masuk

- Surat masuk tidak melalui `menunggu_tu → menunggu_kepala`.
- TU mencatat nomor agenda, memindai, dan mengarsipkan.
- Status yang disarankan: `diarsipkan`.
- Surat masuk tidak boleh dimunculkan sebagai tugas persetujuan.

---

## 4. Matriks role

### 4.1 Kode matriks

| Kode | Arti |
| --- | --- |
| `R` | Baca/lihat |
| `C` | Buat/ajukan |
| `E` | Edit draft/revisi milik sendiri |
| `V` | Verifikasi |
| `A` | Setujui final |
| `M` | Kelola penuh (tambah/ubah/hapus) |
| `S` | Scope klaster sendiri |
| `ALL` | Lintas klaster |
| `—` | Tidak ada akses |

### 4.2 Matriks akses modul

| Modul / aksi | Admin | Pegawai | Kepala Klaster K2–K5 | K1 / TU | Bendahara | Kepala Puskesmas |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard | R sistem | R | R `S` | R `S` + `ALL` untuk surat/laporan | R keuangan | R `ALL` |
| Arsip Surat — lihat | — | R `ALL` (hanya `disetujui`) | R `S` | R `ALL` | — | R `ALL` |
| Arsip Surat — buat/edit | — | — | C/E `S` | C/E `K1`; tidak mengedit konten klaster lain | — | — |
| Arsip Surat — verifikasi TU | — | — | — | V `ALL` (bukan surat sendiri) | — | — |
| Arsip Surat — verifikasi anggaran | — | — | — | — | V `ALL` | — |
| Arsip Surat — setujui | — | — | — | — | — | A `ALL` |
| Keuangan — lihat | — | — | R `S` | R `K1` | R `ALL` | R `ALL` |
| Keuangan — transaksi | — | — | — | — | M `ALL` | — |
| Keuangan — ajukan anggaran | — | — | C `S` | C `K1` | — | — |
| Keuangan — putuskan anggaran | — | — | — | — | A `ALL` | R `ALL` |
| Inventaris — lihat | — | — | R `S` | R `K1` | — | R `ALL` |
| Inventaris — kelola | — | — | M `S` | M `K1` | — | — |
| Pengadaan — lihat | — | — | R `S` | R `K1` | R `ALL` | R `ALL` |
| Pengadaan — ajukan | — | — | C `S` | C `K1` | — | — |
| Pengadaan — verifikasi | — | — | — | — | V `ALL` | — |
| Pengadaan — setujui | — | — | — | — | — | A `ALL` |
| Laporan — lihat | — | R `ALL` (hanya `disetujui`) | R `S` | R `ALL` | — | R `ALL` |
| Laporan — buat/edit | — | — | C/E `S` | C/E `K1` | — | — |
| Laporan — verifikasi | — | — | — | V `ALL` (K2–K5) | — | V laporan asal K1 |
| Arsip Dokumen — lihat | — | R `ALL` | R `S` | R `ALL` | R `ALL` | R `ALL` |
| Arsip Dokumen — kelola | — | — | M `S` | M `ALL` | — | — |
| Manajemen Pengguna | M `ALL` | — | — | — | — | R `ALL` |
| Riwayat Aktivitas | R `ALL` | — | — | — | — | R `ALL` |

Catatan matriks:

- Admin sengaja tidak memiliki akses operasional ke surat, keuangan, inventaris, pengadaan, laporan, dan dokumen.
- K1 hanya lintas klaster pada surat, laporan, dan dokumen umum. Untuk keuangan, inventaris, dan pengadaan, K1 tetap scope K1.
- Pegawai hanya melihat surat dan laporan berstatus `disetujui`.
- Bendahara tidak memiliki akses ke modul surat/laporan/inventaris. Kebutuhan dokumen pengadaan dipenuhi dari lampiran modul Pengadaan.
- Kepala Puskesmas memiliki akses baca lintas klaster dan approval final surat/pengadaan.

### 4.3 Matriks aksi workflow

| Aksi | Admin | Pegawai | KK K2–K5 | K1/TU | Bendahara | Kepala Puskesmas |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Buat surat | — | — | ✓ `S` | ✓ `K1` | — | — |
| Ajukan surat | — | — | ✓ `S` | ✓ `K1` | — | — |
| Verifikasi TU | — | — | — | ✓ `ALL` | — | — |
| Verifikasi anggaran surat pengadaan | — | — | — | — | ✓ `ALL` | — |
| Setujui surat | — | — | — | — | — | ✓ `ALL` |
| Minta revisi surat | — | — | — | ✓ | ✓ | ✓ |
| Ajukan pengadaan | — | — | ✓ `S` | ✓ `K1` | — | — |
| Verifikasi pengadaan | — | — | — | — | ✓ `ALL` | — |
| Setujui pengadaan | — | — | — | — | — | ✓ `ALL` |
| Buat laporan | — | — | ✓ `S` | ✓ `K1` | — | — |
| Verifikasi laporan | — | — | — | ✓ `ALL` | — | ✓ laporan asal K1 |
| Catat/cairkan transaksi | — | — | — | — | ✓ `ALL` | — |
| Putuskan permintaan anggaran | — | — | — | — | ✓ `ALL` | — |
| Kelola pengguna | ✓ | — | — | — | — | — |
| Baca audit log | ✓ | — | — | — | — | ✓ |

---

## 5. State machine modul lain

### 5.1 Modul Pengadaan

Modul Pengadaan **tidak melewati TU**. Bendahara wajib memverifikasi sebelum Kepala Puskesmas dapat menyetujui.

Status: `diajukan`, `diverifikasi`, `disetujui`, `ditolak`, `diterima` (opsional setelah serah terima).

```mermaid
stateDiagram-v2
    [*] --> diajukan: KK ajukan

    diajukan --> diverifikasi: Bendahara verifikasi
    diajukan --> ditolak: Bendahara tolak

    diverifikasi --> disetujui: Kepala Puskesmas setujui
    diverifikasi --> ditolak: Kepala Puskesmas tolak

    disetujui --> diterima: KK terima (opsional)
    disetujui --> [*]
    diterima --> [*]
    ditolak --> [*]
```

Aturan:

- Kepala Puskesmas tidak boleh menyetujui status `diajukan`; harus `diverifikasi` terlebih dahulu.
- Bendahara tidak boleh menyetujui final.
- Penolakan wajib memiliki catatan.
- `ditolak` bersifat terminal; pengajuan ulang membuat record baru.
- `diterima` hanya mencatat serah terima dan tidak mengubah keputusan approval.

### 5.2 Laporan Kegiatan

Status: `draft`, `menunggu_verifikasi`, `revisi`, `disetujui`.

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> menunggu_verifikasi: Kirim
    revisi --> menunggu_verifikasi: Kirim ulang
    menunggu_verifikasi --> disetujui: Verifikasi
    menunggu_verifikasi --> revisi: Minta revisi
    disetujui --> [*]
```

Aturan:

- K1 memverifikasi laporan dari K2–K5.
- Laporan yang dibuat K1 diverifikasi oleh Kepala Puskesmas.
- Kepala Puskesmas tidak memverifikasi laporan K2–K5 pada baseline; cukup monitoring.
- Catatan revisi wajib.

### 5.3 Keuangan

#### Permintaan anggaran

Status: `menunggu`, `disetujui`, `ditolak`.

```mermaid
stateDiagram-v2
    [*] --> menunggu: KK ajukan
    menunggu --> disetujui: Bendahara setujui
    menunggu --> ditolak: Bendahara tolak
    disetujui --> [*]
    ditolak --> [*]
```

Aturan:

- Pengaju: Kepala Klaster. Bendahara tidak mengajukan permintaan anggaran pada baseline agar tidak menyetujui pengajuannya sendiri.
- Bendahara memutuskan berdasarkan ketersediaan pagu.
- Penolakan wajib catatan.

#### Transaksi

Status: `menunggu`, `dicairkan`.

```mermaid
stateDiagram-v2
    [*] --> menunggu: Bendahara catat
    menunggu --> dicairkan: Bendahara cairkan
    dicairkan --> [*]
```

Aturan:

- Hanya Bendahara yang membuat, mengubah, dan mencairkan transaksi.
- Kepala Puskesmas hanya monitoring.

### 5.4 Inventaris dan Arsip Dokumen

Keduanya tidak memiliki approval workflow.

- Inventaris memakai kondisi `baik`, `rusak_ringan`, `rusak_berat`.
- Mutasi inventaris dicatat sebagai pergerakan, bukan approval.
- Dokumen umum langsung aktif setelah diunggah.
- K1 mengelola arsip dokumen lintas klaster; KK lain hanya klaster sendiri.

---

## 6. Kontrak data dan permission

### 6.1 Field surat yang wajib ada

| Field | Tipe | Keterangan |
| --- | --- | --- |
| `route` | enum | `umum`, `tugas_sdm`, `pengadaan`, `surat_masuk` |
| `requiresTu` | boolean | Wajib untuk `umum`; opsional untuk `tugas_sdm`/`pengadaan` |
| `requiresBendahara` | boolean | Wajib `true` untuk `pengadaan` |
| `revisionStage` | enum/null | `tu`, `bendahara`, `kepala` |
| `createdBy` | user id | Pembuat; tidak boleh menjadi verifikator |
| `ownerClusterId` | cluster id | Klaster pemilik surat |
| `status` | enum | Status pada bagian 3.4 |
| `submittedAt` | timestamp | Waktu diajukan |
| `verifiedTuAt` | timestamp/null | Waktu verifikasi TU |
| `verifiedBendaharaAt` | timestamp/null | Waktu verifikasi Bendahara |
| `approvedAt` | timestamp/null | Waktu approval Kepala |

Riwayat approval disimpan di `document_approvals` dengan `stage`, `action`, `notes`, `acted_at`, dan `reviewer_id`.

### 6.2 Permission keys

| Permission | Role pemilik | Keterangan |
| --- | --- | --- |
| `surat.view` | Pegawai, KK, K1, Kepala | Baca surat sesuai scope |
| `surat.create` | KK, K1 | Buat surat |
| `surat.update` | KK, K1 | Edit draft/revisi milik sendiri |
| `surat.delete` | KK, K1 | Hapus draft milik sendiri |
| `surat.download` | Pegawai, KK, K1, Kepala | Unduh lampiran |
| `surat.verify` | K1 | Verifikasi TU |
| `surat.verify_budget` | Bendahara | Verifikasi anggaran surat pengadaan |
| `surat.approve` | Kepala Puskesmas | Approval final surat |
| `laporan.verify` | K1 | Verifikasi laporan K2–K5 |
| `laporan.approve` | Kepala Puskesmas | Verifikasi laporan asal K1 |
| `pengadaan.request` | KK, K1 | Ajukan pengadaan |
| `pengadaan.verify` | Bendahara | Verifikasi pengadaan |
| `pengadaan.approve` | Kepala Puskesmas | Setujui pengadaan |
| `keuangan.view` | KK, K1, Bendahara, Kepala | Lihat keuangan |
| `keuangan.create/update/delete` | Bendahara | Kelola transaksi |
| `keuangan.request` | KK, K1 | Ajukan anggaran |
| `keuangan.approve` | Bendahara | Putuskan anggaran |
| `users.*` | Admin | Kelola pengguna |
| `audit_log.view` | Admin, Kepala Puskesmas | Baca audit |

### 6.3 Invariant yang wajib dijaga

1. Tidak ada perubahan status langsung ke database; semua transisi melalui aksi workflow.
2. Verifikator/approver tidak boleh sama dengan pembuat.
3. K1 tidak boleh memverifikasi surat/laporan yang ia buat.
4. `requiresTu` dan `route` tidak boleh diubah setelah surat diajukan.
5. `requiresBendahara` tidak boleh `false` untuk route `pengadaan`.
6. Approval final surat dan pengadaan hanya oleh Kepala Puskesmas.
7. Verifikasi pengadaan hanya oleh Bendahara.
8. Admin tidak boleh melakukan aksi workflow apa pun.
9. Catatan wajib pada setiap revisi/penolakan.
10. Setiap transisi menulis audit log: aktor, role, waktu, status asal, status tujuan, catatan.
11. Scope K1 lintas klaster hanya berlaku untuk surat, laporan, dan dokumen umum.
12. Pegawai hanya melihat surat/laporan `disetujui`.

---

## 7. Gap prototipe terhadap acuan

Bagian ini bukan instruksi implementasi, tetapi daftar ketidaksesuaian yang harus diselaraskan pada iterasi berikutnya.

| Lokasi | Kondisi saat ini | Perubahan yang diperlukan |
| --- | --- | --- |
| `frontend/src/components/surat/WorkflowBanner.jsx` | Menampilkan satu alur TU → Kepala untuk semua surat | Ganti dengan penjelasan route `umum`, `tugas_sdm`, `pengadaan` |
| `frontend/src/components/surat/SuratFormModal.jsx` | Default `jenisSurat = 'Surat Masuk'`; belum ada route/`requiresTu` | Tambah field route, default surat keluar, validasi `requiresTu` |
| `frontend/src/components/surat/SuratDetailModal.jsx` | Hanya aksi submit/verify TU/approve Kepala | Tambah aksi verifikasi Bendahara dan tampilan route |
| `frontend/src/pages/ArsipSuratPage.jsx` | Submit selalu ke `menunggu_tu` | Hitung status tujuan berdasarkan route dan `requiresTu`; tambah `menunggu_bendahara` |
| `frontend/src/utils/status.js` | Belum ada `menunggu_bendahara` | Tambah status dan labelnya |
| `frontend/src/utils/dashboard.js` | Timeline surat selalu TU → Kepala | Buat timeline route-aware |
| `frontend/src/utils/permissions.js` | `canEditSurat` mengizinkan K1 mengedit semua surat; `canVerifySurat` hanya K1 | Batasi edit ke pembuat; tambah verifikasi Bendahara; batasi scope K1 |
| `frontend/src/utils/permissions.js` | `scopeByCluster` memberi K1 akses semua modul | Batasi K1 lintas klaster ke surat, laporan, dokumen |
| `frontend/src/components/laporan/LaporanDetailModal.jsx` | Verifikasi hanya K1 | Tambah verifikasi Kepala untuk laporan asal K1 |
| `backend/database/seeders/PermissionSeeder.php` | Belum ada `surat.verify_budget`, `laporan.verify` | Tambah permission |
| `backend/database/seeders/RolePermissionSeeder.php` | Bendahara memiliki `surat.view`, `laporan.view`, `inventaris.view` | Sesuaikan dengan matriks (hapus jika tidak diperlukan) |
| `backend/database/seeders/RolePermissionSeeder.php` | K1 tidak memiliki `laporan.verify`; Kepala memiliki `laporan.approve` | Pisahkan verify K1 dan approve Kepala |
| `backend/database/migrations/..._create_document_tables.php` | `documents.status` generik; belum ada route/revision stage | Tambah kolom workflow pada dokumen/surat |
| `backend/database/migrations/..._create_inventory_procurement_tables.php` | `procurements` belum punya `verified_by`/`verified_at` | Tambah kolom verifikasi Bendahara |
| `backend/app/Models/...` | Belum ada state machine/guard | Implementasikan service transisi dan policy |

---

## 8. Acceptance test wajib

### 8.1 Surat

- [ ] Surat `umum` dari K2: submit → `menunggu_tu`; K1 verifikasi → `menunggu_kepala`; Kepala setujui → `disetujui`.
- [ ] Surat `tugas_sdm` dengan `requiresTu=false`: submit → `menunggu_kepala`; K1 tidak melihat tombol verifikasi.
- [ ] Surat `tugas_sdm` dengan `requiresTu=true`: submit → `menunggu_tu`; K1 verifikasi → `menunggu_kepala`.
- [ ] Surat `pengadaan`: Bendahara wajib verifikasi; Kepala tidak bisa approve sebelum `diverifikasi`.
- [ ] Surat `pengadaan` dengan `requiresTu=false`: submit → `menunggu_bendahara`.
- [ ] Surat K1: tidak bisa diverifikasi oleh K1 sendiri; langsung ke Kepala.
- [ ] Revisi dari TU kembali ke `menunggu_tu`; revisi dari Kepala kembali ke `menunggu_kepala`.
- [ ] Catatan revisi kosong ditolak.
- [ ] K1 tidak bisa mengedit surat milik K2.
- [ ] Pegawai hanya melihat surat `disetujui`.

### 8.2 Pengadaan

- [ ] KK mengajukan → `diajukan`.
- [ ] Kepala tidak bisa menyetujui `diajukan`.
- [ ] Bendahara verifikasi → `diverifikasi`.
- [ ] Kepala setujui → `disetujui`.
- [ ] Bendahara/Kepala tolak → `ditolak` dengan catatan.
- [ ] Bendahara tidak bisa approval final.

### 8.3 Laporan

- [ ] Laporan K2 → `menunggu_verifikasi`; K1 verifikasi → `disetujui`.
- [ ] Laporan K1 → diverifikasi Kepala Puskesmas.
- [ ] Revisi → `revisi`; kirim ulang → `menunggu_verifikasi`.

### 8.4 Role dan scope

- [ ] Admin tidak memiliki tombol/aksi workflow.
- [ ] Admin hanya bisa mengelola pengguna dan membaca audit.
- [ ] K1 hanya lintas klaster pada surat, laporan, dan dokumen.
- [ ] K1 tidak melihat keuangan/inventaris/pengadaan klaster lain.
- [ ] Bendahara tidak melihat surat/laporan klaster.
- [ ] Setiap transisi tercatat di audit log.

---

## 9. Keputusan yang ditolak

| Usulan | Alasan ditolak |
| --- | --- |
| Semua surat wajib melalui TU | Bertentangan dengan spesifikasi; memperlambat Surat Tugas/SDM dan pengadaan |
| Membuat role `ktu` terpisah | Menambah duplikasi role; KTU cukup menjadi fungsi K1 |
| Admin menjadi approver cadangan | Mencampur administrasi sistem dengan keputusan operasional |
| TU menjadi approval final | Approval final tetap di Kepala Puskesmas |
| Bendahara menjadi approval final pengadaan | Bendahara hanya verifikasi anggaran; keputusan di Kepala Puskesmas |
| Surat memiliki status `ditolak` | Menyulitkan tindak lanjut; baseline memakai `revisi` |
| Multi-role per pengguna | Menyulitkan audit dan pemisahan tugas pada baseline |

---

## 10. Change control

Perubahan berikut wajib melalui change request:

1. Menambah/menghapus role.
2. Mengubah default `requiresTu`.
3. Mengubah route atau status.
4. Memberi K1 akses lintas klaster pada modul baru.
5. Mengubah aktor approval.
6. Mengizinkan multi-role.

Setiap change request wajib memperbarui:

- dokumen ini (versi dan tanggal),
- permission seeder,
- state machine/guard,
- acceptance test,
- dokumentasi pengguna.
