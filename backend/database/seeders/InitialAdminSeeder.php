<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class InitialAdminSeeder extends Seeder
{
    public function run(): void
    {
        $name = trim((string) env('INITIAL_ADMIN_NAME', ''));
        $email = trim((string) env('INITIAL_ADMIN_EMAIL', ''));
        $password = (string) env('INITIAL_ADMIN_PASSWORD', '');

        if ($name === '' || $email === '' || $password === '') {
            throw new RuntimeException(
                'Konfigurasi INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, dan INITIAL_ADMIN_PASSWORD pada .env wajib diisi.',
            );
        }

        $adminRole = Role::query()->where('name', 'admin')->first();

        if (! $adminRole) {
            throw new RuntimeException(
                'Role admin tidak ditemukan. Pastikan RoleSeeder sudah dijalankan terlebih dahulu.',
            );
        }

        if (User::query()->where('email', $email)->exists()) {
            $this->command?->info("Akun Admin dengan email {$email} sudah terdaftar. Tidak ada data yang ditimpa.");
            return;
        }

        User::create([
            'role_id' => $adminRole->id,
            'cluster_id' => null,
            'name' => $name,
            'email' => $email,
            'password' => Hash::make($password),
            'is_active' => true,
        ]);

        $this->command?->info("Akun Admin awal ({$email}) berhasil dibuat.");
    }
}
