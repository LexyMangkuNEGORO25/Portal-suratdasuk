<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name' => 'admin',
                'display_name' => 'Admin',
                'description' => 'Administrator teknis sistem dan manajemen pengguna.',
            ],
            [
                'name' => 'pegawai',
                'display_name' => 'Pegawai',
                'description' => 'Pegawai Puskesmas yang melihat dan mengunduh dokumen sesuai klaster.',
            ],
            [
                'name' => 'kepala_klaster',
                'display_name' => 'Kepala Klaster',
                'description' => 'Penanggung jawab operasional klaster. Klaster 1 menjalankan fungsi Manajemen/TU.',
            ],
            [
                'name' => 'bendahara',
                'display_name' => 'Bendahara',
                'description' => 'Pengelola anggaran, transaksi keuangan, realisasi, dan verifikasi anggaran pengadaan.',
            ],
            [
                'name' => 'kepala_puskesmas',
                'display_name' => 'Kepala Puskesmas',
                'description' => 'Pimpinan Puskesmas dengan akses monitoring seluruh klaster dan persetujuan akhir.',
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['name' => $role['name']],
                [
                    'display_name' => $role['display_name'],
                    'description' => $role['description'],
                ],
            );
        }
    }
}
