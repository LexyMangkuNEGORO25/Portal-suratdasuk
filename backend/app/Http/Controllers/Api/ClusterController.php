<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cluster;
use Illuminate\Http\JsonResponse;

class ClusterController extends Controller
{
    /**
     * Lima klaster resmi yang boleh dipakai pada aplikasi.
     *
     * Urutan array ini juga dipakai sebagai urutan tampilan agar hasil API
     * konsisten dan tidak bergantung pada urutan ID di database.
     */
    private const OFFICIAL_CLUSTERS = [
        'K1',
        'K2',
        'K3',
        'K4',
        'K5',
    ];

    public function index(): JsonResponse
    {
        $clusters = Cluster::query()
            ->whereIn('code', self::OFFICIAL_CLUSTERS)
            ->get(['id', 'code', 'name', 'description'])
            ->sortBy(fn (Cluster $cluster) => array_search($cluster->code, self::OFFICIAL_CLUSTERS, true))
            ->values()
            ->map(fn (Cluster $cluster) => [
                'id' => $cluster->id,
                'code' => $cluster->code,
                'name' => $cluster->name,
                'description' => $cluster->description,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Daftar klaster resmi berhasil diambil',
            'data' => $clusters,
        ], 200);
    }
}
