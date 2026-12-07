<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    private const FINAL_ROLES = [
        'admin',
        'pegawai',
        'kepala_klaster',
        'bendahara',
        'kepala_puskesmas',
    ];

    private const CLUSTER_REQUIRED_ROLES = [
        'pegawai',
        'kepala_klaster',
    ];

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        $query = User::with(['role', 'cluster'])->orderByDesc('id');

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('role_id')) {
            $query->where('role_id', (int) $request->query('role_id'));
        }

        if ($request->filled('cluster_id')) {
            $query->where('cluster_id', (int) $request->query('cluster_id'));
        }

        if ($request->has('is_active') && $request->query('is_active') !== '') {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $paginator = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'message' => 'Daftar pengguna berhasil diambil',
            'data' => collect($paginator->items())->map(fn (User $user) => $this->formatUser($user))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 200);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role_id' => ['required', 'integer', 'exists:roles,id'],
            'cluster_id' => ['nullable', 'integer', 'exists:clusters,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi data pengguna gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $role = Role::find((int) $request->input('role_id'));
        $clusterId = $request->filled('cluster_id') ? (int) $request->input('cluster_id') : null;

        if ($error = $this->validateRoleAndCluster($role, $clusterId)) {
            return $error;
        }

        $user = DB::transaction(function () use ($request, $role, $clusterId) {
            $created = User::create([
                'role_id' => $role->id,
                'cluster_id' => $clusterId,
                'name' => trim((string) $request->input('name')),
                'email' => trim((string) $request->input('email')),
                'password' => Hash::make((string) $request->input('password')),
                'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
            ]);

            $created->load(['role', 'cluster']);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'create',
                'module' => 'manajemen_pengguna',
                'description' => "Menambahkan pengguna {$created->name} ({$created->email})",
                'subject_type' => User::class,
                'subject_id' => $created->id,
                'old_values' => null,
                'new_values' => $this->auditSnapshot($created),
                'ip_address' => $request->ip(),
            ]);

            return $created;
        });

        return response()->json([
            'success' => true,
            'message' => 'Pengguna berhasil ditambahkan',
            'data' => [
                'user' => $this->formatUser($user),
            ],
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $user = User::with(['role', 'cluster'])->find($id);

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail pengguna berhasil diambil',
            'data' => [
                'user' => $this->formatUser($user),
            ],
        ], 200);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::with(['role', 'cluster'])->find($id);

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'email' => ['sometimes', 'required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'nullable', 'string', 'min:8'],
            'role_id' => ['sometimes', 'required', 'integer', 'exists:roles,id'],
            'cluster_id' => ['sometimes', 'nullable', 'integer', 'exists:clusters,id'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi data pengguna gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $targetRoleId = $request->has('role_id') ? (int) $request->input('role_id') : $user->role_id;
        $role = Role::find($targetRoleId);
        $clusterId = $request->exists('cluster_id')
            ? ($request->filled('cluster_id') ? (int) $request->input('cluster_id') : null)
            : $user->cluster_id;

        if ($error = $this->validateRoleAndCluster($role, $clusterId)) {
            return $error;
        }

        $updated = DB::transaction(function () use ($request, $user, $role, $clusterId) {
            $oldValues = $this->auditSnapshot($user);

            $payload = [
                'role_id' => $role->id,
                'cluster_id' => $clusterId,
            ];

            if ($request->has('name')) {
                $payload['name'] = trim((string) $request->input('name'));
            }

            if ($request->has('email')) {
                $payload['email'] = trim((string) $request->input('email'));
            }

            if ($request->filled('password')) {
                $payload['password'] = Hash::make((string) $request->input('password'));
            }

            $user->update($payload);
            $user->load(['role', 'cluster']);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'update',
                'module' => 'manajemen_pengguna',
                'description' => "Memperbarui data pengguna {$user->name} ({$user->email})",
                'subject_type' => User::class,
                'subject_id' => $user->id,
                'old_values' => $oldValues,
                'new_values' => $this->auditSnapshot($user),
                'ip_address' => $request->ip(),
            ]);

            return $user;
        });

        return response()->json([
            'success' => true,
            'message' => 'Data pengguna berhasil diperbarui',
            'data' => [
                'user' => $this->formatUser($updated),
            ],
        ], 200);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = User::with(['role', 'cluster'])->find($id);

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna tidak ditemukan',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'is_active' => ['required', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi status pengguna gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        $nextStatus = $request->boolean('is_active');

        if ($user->id === $request->user()->id && ! $nextStatus) {
            return response()->json([
                'success' => false,
                'message' => 'Admin tidak diizinkan menonaktifkan akunnya sendiri',
            ], 422);
        }

        $oldStatus = (bool) $user->is_active;

        DB::transaction(function () use ($request, $user, $oldStatus, $nextStatus) {
            $user->update(['is_active' => $nextStatus]);
            $action = $nextStatus ? 'activate' : 'deactivate';

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => $action,
                'module' => 'manajemen_pengguna',
                'description' => ($nextStatus ? 'Mengaktifkan' : 'Menonaktifkan') . " akun pengguna {$user->name} ({$user->email})",
                'subject_type' => User::class,
                'subject_id' => $user->id,
                'old_values' => ['is_active' => $oldStatus],
                'new_values' => ['is_active' => $nextStatus],
                'ip_address' => $request->ip(),
            ]);
        });

        $user->refresh();

        return response()->json([
            'success' => true,
            'message' => $nextStatus ? 'Pengguna berhasil diaktifkan' : 'Pengguna berhasil dinonaktifkan',
            'data' => [
                'user' => $this->formatUser($user),
            ],
        ], 200);
    }

    private function validateRoleAndCluster(?Role $role, ?int $clusterId): ?JsonResponse
    {
        if (! $role || ! in_array($role->name, self::FINAL_ROLES, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Role tidak valid. Hanya lima role resmi yang diizinkan.',
            ], 422);
        }

        if (in_array($role->name, self::CLUSTER_REQUIRED_ROLES, true) && ! $clusterId) {
            return response()->json([
                'success' => false,
                'message' => 'Role Kepala Klaster dan Pegawai wajib memiliki cluster_id.',
            ], 422);
        }

        if (! in_array($role->name, self::CLUSTER_REQUIRED_ROLES, true) && $clusterId !== null) {
            return response()->json([
                'success' => false,
                'message' => 'Role Admin, Bendahara, dan Kepala Puskesmas harus memiliki cluster_id null.',
            ], 422);
        }

        return null;
    }

    private function auditSnapshot(User $user): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'role_id' => $user->role_id,
            'cluster_id' => $user->cluster_id,
            'is_active' => (bool) $user->is_active,
        ];
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_active' => (bool) $user->is_active,
            'role' => $user->role ? [
                'id' => $user->role->id,
                'name' => $user->role->name,
                'display_name' => $user->role->display_name,
            ] : null,
            'cluster' => $user->cluster ? [
                'id' => $user->cluster->id,
                'code' => $user->cluster->code,
                'name' => $user->cluster->name,
            ] : null,
            'created_at' => $user->created_at?->toISOString(),
            'updated_at' => $user->updated_at?->toISOString(),
        ];
    }
}
