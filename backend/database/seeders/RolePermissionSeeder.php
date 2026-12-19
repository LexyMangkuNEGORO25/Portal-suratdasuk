<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        $matrix = [
            'admin' => [
                'dashboard.view',
                'users.view',
                'users.create',
                'users.update',
                'users.delete',
                'audit_log.view',
                'document_folder.view',
                'document_folder.create',
                'document_folder.update',
                'document_folder.delete',
                'shared_document.view',
                'shared_document.download',
            ],
            'pegawai' => [
                'dashboard.view',
                'surat.view',
                'surat.download',
                'inventaris.view',
                'laporan.view',
                'laporan.download',
                'dokumen.view',
                'dokumen.download',
            ],
            'kepala_klaster' => [
                'dashboard.view',
                'surat.view',
                'surat.create',
                'surat.update',
                'surat.delete',
                'surat.download',
                'surat.verify',
                'keuangan.request',
                'inventaris.view',
                'inventaris.create',
                'inventaris.update',
                'inventaris.delete',
                'inventaris.movement',
                'pengadaan.view',
                'pengadaan.request',
                'pengadaan.receive',
                'laporan.view',
                'laporan.create',
                'laporan.update',
                'laporan.delete',
                'laporan.download',
                'dokumen.view',
                'dokumen.create',
                'dokumen.update',
                'dokumen.delete',
                'dokumen.download',
                'document_folder.view',
                'shared_document.view',
                'shared_document.create',
                'shared_document.update',
                'shared_document.delete',
                'shared_document.download',
            ],
            'bendahara' => [
                'dashboard.view',
                'surat.view',
                'surat.download',
                'keuangan.view',
                'keuangan.create',
                'keuangan.update',
                'keuangan.delete',
                'inventaris.view',
                'pengadaan.view',
                'pengadaan.verify',
                'laporan.view',
                'dokumen.view',
                'dokumen.download',
            ],
            'kepala_puskesmas' => [
                'dashboard.view',
                'surat.view',
                'surat.download',
                'surat.approve',
                'keuangan.view',
                'keuangan.approve',
                'inventaris.view',
                'pengadaan.view',
                'pengadaan.approve',
                'laporan.view',
                'laporan.download',
                'laporan.approve',
                'dokumen.view',
                'dokumen.download',
                'users.view',
                'audit_log.view',
            ],
        ];

        $permissionsByName = Permission::query()->pluck('id', 'name');

        foreach ($matrix as $roleName => $permissionNames) {
            $role = Role::query()->where('name', $roleName)->first();
            if (! $role) {
                continue;
            }

            $permissionIds = collect($permissionNames)
                ->map(fn (string $name) => $permissionsByName->get($name))
                ->filter()
                ->values()
                ->all();

            $role->permissions()->syncWithoutDetaching($permissionIds);
        }
    }
}
