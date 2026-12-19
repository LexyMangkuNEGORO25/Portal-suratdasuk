<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DocumentFolder;
use App\Models\User;
use App\Services\DocumentFolderAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;

class DocumentFolderController extends Controller
{
    private const ACTIVITY_MODULE = 'arsip_dokumen_bersama';

    public function index(Request $request, DocumentFolderAccessService $accessService): JsonResponse
    {
        $user = $request->user();

        $folders = DocumentFolder::query()
            ->with(['parent:id,parent_id,name,access_key_hash,key_version', 'creator:id,name'])
            ->withCount(['documents', 'children'])
            ->orderBy('name')
            ->get()
            ->filter(function (DocumentFolder $folder) use ($user, $accessService) {
                if ($folder->isRoot()) {
                    return true;
                }

                return $folder->parent !== null
                    && $accessService->isUnlocked($user, $folder->parent);
            })
            ->values()
            ->map(fn (DocumentFolder $folder) => $this->formatFolder($folder, $user, $accessService));

        return response()->json([
            'success' => true,
            'message' => 'Daftar folder dokumen bersama berhasil diambil.',
            'data' => $folders,
        ], 200);
    }

    public function store(Request $request): JsonResponse
    {
        if (is_string($request->input('name'))) {
            $request->merge([
                'name' => trim($request->input('name')),
            ]);
        }

        $isSubfolder = $request->filled('parent_id');
        $parentIdInput = $isSubfolder ? (int) $request->input('parent_id') : null;

        $validated = $request->validate([
            'parent_id' => ['nullable', 'integer', 'exists:document_folders,id'],
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('document_folders', 'name')->where(
                    fn ($query) => $parentIdInput === null
                        ? $query->whereNull('parent_id')
                        : $query->where('parent_id', $parentIdInput)
                ),
            ],
            'description' => ['nullable', 'string'],
            'key' => [$isSubfolder ? 'required' : 'nullable', 'string', 'min:4', 'max:100'],
        ], [
            'name.required' => 'Nama folder wajib diisi.',
            'name.unique' => 'Nama folder sudah digunakan.',
            'parent_id.exists' => 'Folder induk tidak ditemukan.',
            'key.required' => 'Kunci akses wajib diisi untuk subfolder.',
            'key.min' => 'Kunci akses minimal 4 karakter.',
            'key.max' => 'Kunci akses maksimal 100 karakter.',
        ]);

        $parentId = array_key_exists('parent_id', $validated) && $validated['parent_id'] !== null
            ? (int) $validated['parent_id']
            : null;

        $result = DB::transaction(function () use ($validated, $parentId, $request) {
            if ($parentId !== null) {
                $parent = DocumentFolder::query()->whereKey($parentId)->lockForUpdate()->first();
                if (! $parent) {
                    return ['error' => $this->hierarchyErrorResponse('Folder induk tidak ditemukan.')];
                }
            }

            $hierarchyError = $this->validateFolderHierarchy(null, $parentId);
            if ($hierarchyError !== null) {
                return ['error' => $this->hierarchyErrorResponse($hierarchyError)];
            }

            $created = DocumentFolder::create([
                'parent_id' => $parentId,
                'name' => trim($validated['name']),
                'description' => $validated['description'] ?? null,
                'created_by' => $request->user()->id,
            ]);

            if (! empty($validated['key'])) {
                $created->access_key_hash = Hash::make($validated['key']);
                $created->access_key_updated_at = now();
                $created->save();
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'create',
                'module' => self::ACTIVITY_MODULE,
                'description' => "Membuat folder arsip bersama: {$created->name}",
                'subject_type' => DocumentFolder::class,
                'subject_id' => $created->id,
                'old_values' => null,
                'new_values' => $this->folderSnapshot($created),
                'ip_address' => $request->ip(),
            ]);

            return ['folder' => $created];
        });

        if (isset($result['error'])) {
            return $result['error'];
        }

        $folder = $result['folder'];

        $folder->load(['parent:id,name', 'creator:id,name'])->loadCount(['documents', 'children']);

        return response()->json([
            'success' => true,
            'message' => 'Folder dokumen bersama berhasil dibuat.',
            'data' => $this->formatFolder($folder),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $folder = DocumentFolder::find($id);
        if (! $folder) {
            return response()->json([
                'success' => false,
                'message' => 'Folder dokumen bersama tidak ditemukan.',
            ], 404);
        }

        if (is_string($request->input('name'))) {
            $request->merge([
                'name' => trim($request->input('name')),
            ]);
        }

        $targetParentId = $request->has('parent_id')
            ? ($request->input('parent_id') !== null && $request->input('parent_id') !== '' ? (int) $request->input('parent_id') : null)
            : ($folder->parent_id !== null ? (int) $folder->parent_id : null);

        $validated = $request->validate([
            'parent_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:document_folders,id',
                Rule::notIn([$folder->id]),
            ],
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('document_folders', 'name')
                    ->where(
                        fn ($query) => $targetParentId === null
                            ? $query->whereNull('parent_id')
                            : $query->where('parent_id', $targetParentId)
                    )
                    ->ignore($folder->id),
            ],
            'description' => ['nullable', 'string'],
        ], [
            'name.required' => 'Nama folder wajib diisi.',
            'name.unique' => 'Nama folder sudah digunakan.',
            'parent_id.exists' => 'Folder induk tidak ditemukan.',
            'parent_id.not_in' => 'Folder tidak dapat menjadi induk bagi dirinya sendiri.',
        ]);

        $parentProvided = array_key_exists('parent_id', $validated);
        $requestedParentId = $parentProvided && $validated['parent_id'] !== null
            ? (int) $validated['parent_id']
            : null;

        $result = DB::transaction(function () use ($id, $validated, $parentProvided, $requestedParentId, $request) {
            if ($requestedParentId !== null && $requestedParentId !== $id) {
                $lockIds = [$id, $requestedParentId];
                sort($lockIds, SORT_NUMERIC);

                $lockedFolders = DocumentFolder::query()
                    ->whereIn('id', $lockIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                $lockedFolder = $lockedFolders->get($id);
                $lockedParent = $lockedFolders->get($requestedParentId);
            } else {
                $lockedFolder = DocumentFolder::query()->whereKey($id)->lockForUpdate()->first();
                $lockedParent = null;
            }

            if (! $lockedFolder) {
                return [
                    'error' => response()->json([
                        'success' => false,
                        'message' => 'Folder dokumen bersama tidak ditemukan.',
                    ], 404),
                ];
            }

            $currentParentId = $lockedFolder->parent_id !== null ? (int) $lockedFolder->parent_id : null;
            $newParentId = $parentProvided ? $requestedParentId : null;

            if ($parentProvided && $newParentId !== $currentParentId) {
                if ($newParentId !== null && ! $lockedParent) {
                    return ['error' => $this->hierarchyErrorResponse('Folder induk tidak ditemukan.')];
                }

                $hierarchyError = $this->validateFolderHierarchy($lockedFolder, $newParentId);
                if ($hierarchyError !== null) {
                    return ['error' => $this->hierarchyErrorResponse($hierarchyError)];
                }
            }

            $oldValues = $this->folderSnapshot($lockedFolder);

            $lockedFolder->update([
                'parent_id' => $parentProvided ? $validated['parent_id'] : $lockedFolder->parent_id,
                'name' => trim($validated['name']),
                'description' => array_key_exists('description', $validated) ? $validated['description'] : $lockedFolder->description,
            ]);

            $newValues = $this->folderSnapshot($lockedFolder);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'update',
                'module' => self::ACTIVITY_MODULE,
                'description' => $this->folderUpdateDescription($oldValues, $newValues),
                'subject_type' => DocumentFolder::class,
                'subject_id' => $lockedFolder->id,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => $request->ip(),
            ]);

            return ['folder' => $lockedFolder];
        });

        if (isset($result['error'])) {
            return $result['error'];
        }

        $folder = $result['folder'];

        $folder->load(['parent:id,name', 'creator:id,name'])->loadCount(['documents', 'children']);

        return response()->json([
            'success' => true,
            'message' => 'Folder dokumen bersama berhasil diperbarui.',
            'data' => $this->formatFolder($folder),
        ], 200);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $errorResponse = DB::transaction(function () use ($id, $request): ?JsonResponse {
            $folder = DocumentFolder::query()->whereKey($id)->lockForUpdate()->first();
            if (! $folder) {
                return response()->json([
                    'success' => false,
                    'message' => 'Folder dokumen bersama tidak ditemukan.',
                ], 404);
            }

            if ($folder->documents()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Folder tidak dapat dihapus karena masih memiliki dokumen aktif.',
                ], 422);
            }

            if ($folder->documents()->withTrashed()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Folder tidak dapat dihapus karena masih memiliki riwayat dokumen terhapus (soft delete).',
                ], 422);
            }

            if ($folder->children()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Folder tidak dapat dihapus karena masih memiliki subfolder.',
                ], 422);
            }

            $oldValues = $this->folderDeleteSnapshot($folder);

            $folder->delete();

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'delete',
                'module' => self::ACTIVITY_MODULE,
                'description' => "Menghapus folder arsip bersama: {$oldValues['name']}",
                'subject_type' => DocumentFolder::class,
                'subject_id' => $oldValues['id'],
                'old_values' => $oldValues,
                'new_values' => null,
                'ip_address' => $request->ip(),
            ]);

            return null;
        });

        if ($errorResponse !== null) {
            return $errorResponse;
        }

        return response()->json([
            'success' => true,
            'message' => 'Folder dokumen bersama berhasil dihapus.',
        ], 200);
    }

    /**
     * Build the auditable snapshot for a folder.
     */
    private function folderSnapshot(DocumentFolder $folder): array
    {
        return [
            'parent_id' => $folder->parent_id !== null ? (int) $folder->parent_id : null,
            'name' => $folder->name,
            'description' => $folder->description,
        ];
    }

    /**
     * Build the complete snapshot used before a folder is hard deleted.
     */
    private function folderDeleteSnapshot(DocumentFolder $folder): array
    {
        return [
            'id' => $folder->id,
            'parent_id' => $folder->parent_id !== null ? (int) $folder->parent_id : null,
            'name' => $folder->name,
            'description' => $folder->description,
            'created_by' => $folder->created_by,
            'created_at' => $folder->created_at?->toISOString(),
        ];
    }

    /**
     * Describe what changed during a folder update.
     */
    private function folderUpdateDescription(array $oldValues, array $newValues): string
    {
        $nameChanged = $oldValues['name'] !== $newValues['name'];
        $parentChanged = $oldValues['parent_id'] !== $newValues['parent_id'];
        $oldParent = $oldValues['parent_id'] === null ? 'root' : (string) $oldValues['parent_id'];
        $newParent = $newValues['parent_id'] === null ? 'root' : (string) $newValues['parent_id'];

        if ($nameChanged && $parentChanged) {
            return "Mengubah nama dan memindahkan folder arsip bersama: {$oldValues['name']} -> {$newValues['name']} (parent_id {$oldParent} -> {$newParent})";
        }

        if ($parentChanged) {
            return "Memindahkan folder arsip bersama: {$newValues['name']} (parent_id {$oldParent} -> {$newParent})";
        }

        if ($nameChanged) {
            return "Mengubah nama folder arsip bersama: {$oldValues['name']} -> {$newValues['name']}";
        }

        return "Memperbarui folder arsip bersama: {$newValues['name']}";
    }

    /**
     * Validate a folder placement before it is persisted.
     *
     * A folder may not be placed below itself or one of its descendants,
     * and the resulting hierarchy must not exceed MAX_DEPTH levels.
     */
    private function validateFolderHierarchy(?DocumentFolder $folder, ?int $parentId): ?string
    {
        if ($parentId === null) {
            if ($folder !== null && $folder->subtreeHeight() > DocumentFolder::MAX_DEPTH) {
                return 'Pemindahan folder akan melebihi kedalaman maksimum '.DocumentFolder::MAX_DEPTH.' tingkat.';
            }

            return null;
        }

        $parent = DocumentFolder::query()
            ->select(['id', 'parent_id'])
            ->find($parentId);

        if (! $parent) {
            return 'Folder induk tidak ditemukan.';
        }

        $newDepth = $parent->depth() + 1;

        if ($folder !== null) {
            if ($parent->id === $folder->id || in_array($parent->id, $folder->descendantIds(), true)) {
                return 'Folder induk tidak boleh folder itu sendiri atau turunannya.';
            }

            if (($newDepth + $folder->subtreeHeight() - 1) > DocumentFolder::MAX_DEPTH) {
                return 'Pemindahan folder akan melebihi kedalaman maksimum '.DocumentFolder::MAX_DEPTH.' tingkat.';
            }
        } elseif ($newDepth > DocumentFolder::MAX_DEPTH) {
            return 'Folder tidak dapat dibuat karena akan melebihi kedalaman maksimum '.DocumentFolder::MAX_DEPTH.' tingkat.';
        }

        return null;
    }

    private function hierarchyErrorResponse(string $message): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => [
                'parent_id' => [$message],
            ],
        ], 422);
    }

    public function unlock(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $folder = DocumentFolder::find($id);
        if (! $folder) {
            return response()->json([
                'success' => false,
                'message' => 'Folder tidak ditemukan.',
            ], 404);
        }

        $user = $request->user();
        $firstLocked = $accessService->firstLockedAncestor($user, $folder);

        if ($firstLocked !== null && (int) $firstLocked->getKey() !== (int) $folder->getKey()) {
            return response()->json([
                'message' => 'Folder leluhur masih terkunci. Buka kunci secara berurutan.',
                'locked' => true,
                'root_folder_id' => (int) $firstLocked->getKey(),
                'root_folder_name' => $firstLocked->name,
            ], 423);
        }

        if (! $folder->hasAccessKey()) {
            if ($folder->isRoot()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Folder tidak memerlukan kunci akses.',
                    'data' => [
                        'root_folder_id' => (int) $folder->id,
                        'is_unlocked' => true,
                    ],
                ], 200);
            }

            return response()->json([
                'success' => false,
                'message' => 'Subfolder ini belum memiliki kunci akses.',
            ], 422);
        }

        $validated = $request->validate([
            'key' => ['required', 'string', 'min:4', 'max:100'],
        ]);

        $rateKey = "folder_unlock_attempt:{$user->id}:{$folder->id}:{$request->ip()}";

        if (RateLimiter::tooManyAttempts($rateKey, 5)) {
            $seconds = RateLimiter::availableIn($rateKey);

            return response()->json([
                'success' => false,
                'message' => "Terlalu banyak percobaan. Silakan coba lagi dalam {$seconds} detik.",
            ], 429);
        }

        if (! $accessService->verifyAndUnlock($user, $folder, $validated['key'])) {
            RateLimiter::hit($rateKey, 60);

            return response()->json([
                'success' => false,
                'message' => 'Kunci akses tidak sesuai.',
            ], 422);
        }

        RateLimiter::clear($rateKey);

        return response()->json([
            'success' => true,
            'message' => 'Akses folder utama berhasil dibuka.',
            'data' => [
                'root_folder_id' => (int) $folder->id,
                'is_unlocked' => true,
            ],
        ], 200);
    }

    public function setAccessKey(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $folder = DocumentFolder::find($id);
        if (! $folder) {
            return response()->json([
                'success' => false,
                'message' => 'Folder tidak ditemukan.',
            ], 404);
        }

        $validated = $request->validate([
            'key' => ['required', 'string', 'min:4', 'max:100'],
        ]);

        $hadKey = $folder->hasAccessKey();
        $folder->access_key_hash = Hash::make($validated['key']);
        $folder->access_key_updated_at = now();
        $accessService->revokeAllAccess($folder);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => $hadKey ? 'update_access_key' : 'set_access_key',
            'module' => self::ACTIVITY_MODULE,
            'subject_type' => DocumentFolder::class,
            'subject_id' => $folder->id,
            'description' => ($hadKey ? 'Mengganti' : 'Mengatur') . " kunci akses folder utama: {$folder->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => $hadKey ? 'Kunci akses folder utama berhasil diganti.' : 'Kunci akses folder utama berhasil diatur.',
            'data' => $this->formatFolder($folder->fresh(['parent:id,name', 'creator:id,name']), $request->user(), $accessService),
        ], 200);
    }

    public function resetAccessKey(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $folder = DocumentFolder::find($id);
        if (! $folder) {
            return response()->json([
                'success' => false,
                'message' => 'Folder tidak ditemukan.',
            ], 404);
        }

        if (! $folder->isRoot()) {
            return response()->json([
                'success' => false,
                'message' => 'Kunci akses hanya dapat direset pada folder utama.',
            ], 422);
        }

        $folder->access_key_hash = null;
        $folder->access_key_updated_at = now();
        $accessService->revokeAllAccess($folder);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'reset_access_key',
            'module' => self::ACTIVITY_MODULE,
            'subject_type' => DocumentFolder::class,
            'subject_id' => $folder->id,
            'description' => "Mereset kunci akses folder utama: {$folder->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kunci akses folder utama berhasil direset.',
            'data' => $this->formatFolder($folder->fresh(['parent:id,name', 'creator:id,name']), $request->user(), $accessService),
        ], 200);
    }

    private function formatFolder(DocumentFolder $folder, ?User $user = null, ?DocumentFolderAccessService $accessService = null): array
    {
        $isLocked = ! $folder->isRoot() || $folder->hasAccessKey();
        $isUnlocked = ($user && $accessService) ? $accessService->isUnlocked($user, $folder) : ! $isLocked;

        return [
            'id' => $folder->id,
            'parent_id' => $folder->parent_id,
            'parent' => $folder->parent ? [
                'id' => $folder->parent->id,
                'name' => $folder->parent->name,
            ] : null,
            'name' => $folder->name,
            'description' => $folder->description,
            'is_locked' => $isLocked,
            'is_unlocked' => $isUnlocked,
            'created_by' => $folder->created_by,
            'creator' => $folder->creator ? [
                'id' => $folder->creator->id,
                'name' => $folder->creator->name,
            ] : null,
            'documents_count' => $folder->documents_count ?? 0,
            'children_count' => $folder->children_count ?? 0,
            'created_at' => $folder->created_at?->toISOString(),
            'updated_at' => $folder->updated_at?->toISOString(),
        ];
    }
}
