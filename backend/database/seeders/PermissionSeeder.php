<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['name' => 'dashboard.view', 'display_name' => 'Lihat Dashboard', 'description' => 'Melihat ringkasan dashboard.'],

            ['name' => 'surat.view', 'display_name' => 'Lihat Arsip Surat', 'description' => 'Melihat daftar dan detail surat penting.'],
            ['name' => 'surat.create', 'display_name' => 'Tambah Surat', 'description' => 'Membuat atau mengunggah surat penting.'],
            ['name' => 'surat.update', 'display_name' => 'Ubah Surat', 'description' => 'Mengubah data surat penting.'],
            ['name' => 'surat.delete', 'display_name' => 'Hapus Surat', 'description' => 'Menghapus surat penting.'],
            ['name' => 'surat.download', 'display_name' => 'Unduh Surat', 'description' => 'Mengunduh lampiran surat penting.'],
            ['name' => 'surat.verify', 'display_name' => 'Verifikasi Administrasi Surat', 'description' => 'Verifikasi administrasi surat oleh Klaster 1 (Manajemen/TU).'],
            ['name' => 'surat.approve', 'display_name' => 'Setujui Surat', 'description' => 'Persetujuan akhir surat oleh Kepala Puskesmas.'],

            ['name' => 'keuangan.view', 'display_name' => 'Lihat Keuangan', 'description' => 'Melihat anggaran, transaksi, dan realisasi keuangan.'],
            ['name' => 'keuangan.create', 'display_name' => 'Tambah Transaksi Keuangan', 'description' => 'Mencatat anggaran, transaksi, atau realisasi keuangan.'],
            ['name' => 'keuangan.update', 'display_name' => 'Ubah Transaksi Keuangan', 'description' => 'Mengubah data anggaran atau transaksi keuangan.'],
            ['name' => 'keuangan.delete', 'display_name' => 'Hapus Transaksi Keuangan', 'description' => 'Menghapus data transaksi keuangan.'],
            ['name' => 'keuangan.request', 'display_name' => 'Ajukan Anggaran', 'description' => 'Mengajukan permohonan anggaran klaster.'],
            ['name' => 'keuangan.approve', 'display_name' => 'Setujui Pengajuan Anggaran', 'description' => 'Menyetujui pengajuan anggaran.'],

            ['name' => 'inventaris.view', 'display_name' => 'Lihat Inventaris', 'description' => 'Melihat data inventaris.'],
            ['name' => 'inventaris.create', 'display_name' => 'Tambah Inventaris', 'description' => 'Menambahkan item inventaris.'],
            ['name' => 'inventaris.update', 'display_name' => 'Ubah Inventaris', 'description' => 'Mengubah data item inventaris.'],
            ['name' => 'inventaris.delete', 'display_name' => 'Hapus Inventaris', 'description' => 'Menghapus item inventaris.'],
            ['name' => 'inventaris.movement', 'display_name' => 'Catat Mutasi Inventaris', 'description' => 'Mencatat perpindahan atau mutasi inventaris.'],

            ['name' => 'pengadaan.view', 'display_name' => 'Lihat Pengadaan', 'description' => 'Melihat daftar dan detail pengadaan.'],
            ['name' => 'pengadaan.request', 'display_name' => 'Ajukan Pengadaan', 'description' => 'Mengajukan usulan pengadaan barang/jasa.'],
            ['name' => 'pengadaan.verify', 'display_name' => 'Verifikasi Anggaran Pengadaan', 'description' => 'Memverifikasi ketersediaan anggaran pengadaan oleh Bendahara.'],
            ['name' => 'pengadaan.approve', 'display_name' => 'Setujui Pengadaan', 'description' => 'Menyetujui usulan pengadaan oleh Kepala Puskesmas.'],
            ['name' => 'pengadaan.receive', 'display_name' => 'Terima Pengadaan', 'description' => 'Mencatat penerimaan barang pengadaan.'],

            ['name' => 'laporan.view', 'display_name' => 'Lihat Laporan Kegiatan', 'description' => 'Melihat daftar dan detail laporan kegiatan.'],
            ['name' => 'laporan.create', 'display_name' => 'Tambah Laporan Kegiatan', 'description' => 'Membuat laporan kegiatan.'],
            ['name' => 'laporan.update', 'display_name' => 'Ubah Laporan Kegiatan', 'description' => 'Mengubah laporan kegiatan.'],
            ['name' => 'laporan.delete', 'display_name' => 'Hapus Laporan Kegiatan', 'description' => 'Menghapus laporan kegiatan.'],
            ['name' => 'laporan.download', 'display_name' => 'Unduh Laporan Kegiatan', 'description' => 'Mengunduh lampiran laporan kegiatan.'],
            ['name' => 'laporan.approve', 'display_name' => 'Setujui Laporan Kegiatan', 'description' => 'Menyetujui laporan kegiatan.'],

            ['name' => 'dokumen.view', 'display_name' => 'Lihat Arsip Dokumen Umum', 'description' => 'Melihat daftar dan detail dokumen umum.'],
            ['name' => 'dokumen.create', 'display_name' => 'Tambah Dokumen Umum', 'description' => 'Mengunggah dokumen umum.'],
            ['name' => 'dokumen.update', 'display_name' => 'Ubah Dokumen Umum', 'description' => 'Mengubah data dokumen umum.'],
            ['name' => 'dokumen.delete', 'display_name' => 'Hapus Dokumen Umum', 'description' => 'Menghapus dokumen umum.'],
            ['name' => 'dokumen.download', 'display_name' => 'Unduh Dokumen Umum', 'description' => 'Mengunduh lampiran dokumen umum.'],

            ['name' => 'users.view', 'display_name' => 'Lihat Pengguna', 'description' => 'Melihat daftar dan detail pengguna.'],
            ['name' => 'users.create', 'display_name' => 'Tambah Pengguna', 'description' => 'Membuat akun pengguna baru.'],
            ['name' => 'users.update', 'display_name' => 'Ubah Pengguna', 'description' => 'Mengubah data, role, klaster, atau status aktif pengguna.'],
            ['name' => 'users.delete', 'display_name' => 'Hapus Pengguna', 'description' => 'Menonaktifkan atau menghapus akun pengguna.'],

            ['name' => 'audit_log.view', 'display_name' => 'Lihat Riwayat Aktivitas', 'description' => 'Melihat log aktivitas sistem.'],

            ['name' => 'document_folder.view', 'display_name' => 'Lihat Folder Dokumen Bersama', 'description' => 'Melihat daftar folder pada arsip dokumen bersama.'],
            ['name' => 'document_folder.create', 'display_name' => 'Buat Folder Dokumen Bersama', 'description' => 'Membuat folder baru pada arsip dokumen bersama.'],
            ['name' => 'document_folder.update', 'display_name' => 'Ubah Folder Dokumen Bersama', 'description' => 'Mengubah nama atau deskripsi folder dokumen bersama.'],
            ['name' => 'document_folder.delete', 'display_name' => 'Hapus Folder Dokumen Bersama', 'description' => 'Menghapus folder kosong pada arsip dokumen bersama.'],

            ['name' => 'shared_document.view', 'display_name' => 'Lihat Dokumen Bersama', 'description' => 'Melihat daftar dan detail dokumen bersama.'],
            ['name' => 'shared_document.create', 'display_name' => 'Unggah Dokumen Bersama', 'description' => 'Mengunggah dokumen ke folder bersama.'],
            ['name' => 'shared_document.update', 'display_name' => 'Ubah Dokumen Bersama', 'description' => 'Mengubah data dokumen bersama.'],
            ['name' => 'shared_document.delete', 'display_name' => 'Hapus Dokumen Bersama', 'description' => 'Menghapus dokumen bersama.'],
            ['name' => 'shared_document.download', 'display_name' => 'Unduh Dokumen Bersama', 'description' => 'Mengunduh file dokumen bersama.'],
        ];

        foreach ($permissions as $permission) {
            Permission::updateOrCreate(
                ['name' => $permission['name']],
                [
                    'display_name' => $permission['display_name'],
                    'description' => $permission['description'],
                ],
            );
        }
    }
}
