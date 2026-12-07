<?php

namespace Database\Seeders;

use App\Models\Cluster;
use Illuminate\Database\Seeder;

class ClusterSeeder extends Seeder
{
    public function run(): void
    {
        $clusters = [
            [
                'code' => 'K1',
                'name' => 'Klaster 1 - Manajemen',
                'description' => 'Klaster Manajemen dan Tata Usaha (TU) UPT Puskesmas Dasuk.',
            ],
            [
                'code' => 'K2',
                'name' => 'Klaster 2 - Ibu dan Anak',
                'description' => 'Klaster pelayanan kesehatan ibu, anak, dan remaja.',
            ],
            [
                'code' => 'K3',
                'name' => 'Klaster 3 - Usia Dewasa dan Lansia',
                'description' => 'Klaster pelayanan kesehatan usia dewasa dan lanjut usia.',
            ],
            [
                'code' => 'K4',
                'name' => 'Klaster 4 - Penyakit Menular',
                'description' => 'Klaster penanggulangan penyakit menular dan kesehatan lingkungan.',
            ],
            [
                'code' => 'K5',
                'name' => 'Klaster 5 - Lintas Klaster',
                'description' => 'Klaster pelayanan lintas klaster (UGD, laboratorium, farmasi, dll).',
            ],
        ];

        foreach ($clusters as $cluster) {
            Cluster::updateOrCreate(
                ['code' => $cluster['code']],
                [
                    'name' => $cluster['name'],
                    'description' => $cluster['description'],
                ],
            );
        }
    }
}
