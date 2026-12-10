<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use Illuminate\Http\JsonResponse;

class RoleController extends Controller
{
    /**
     * Lima role resmi yang boleh dipakai pada aplikasi.
     *
     * Urutan array ini juga dipakai sebagai urutan tampilan agar hasil API
     * konsisten dan tidak bergantung pada urutan ID di database.
     */
    private const OFFICIAL_ROLES = [
        'admin',
        'pegawai',
        'kepala_klaster',
        'bendahara',
        'kepala_puskesmas',
    ];

    public function index(): JsonResponse
    {
        $roles = Role::query()
            ->whereIn('name', self::OFFICIAL_ROLES)
            ->get(['id', 'name', 'display_name', 'description'])
            ->sortBy(fn (Role $role) => array_search($role->name, self::OFFICIAL_ROLES, true))
            ->values()
            ->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'display_name' => $role->display_name,
                'description' => $role->description,
            ]);

        return response()->json([
            'success' => true,
            'message' => 'Daftar role resmi berhasil diambil',
            'data' => $roles,
        ], 200);
    }
}
