<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DocumentFolder;
use App\Models\SharedDocument;
use App\Services\DocumentFolderAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class SharedDocumentController extends Controller
{
    private const STORAGE_DISK = 'local';
    private const STORAGE_DIR = 'shared-documents';
    private const ACTIVITY_MODULE = 'arsip_dokumen_bersama';

    public function index(Request $request, DocumentFolderAccessService $accessService): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);
        $user = $request->user();

        $query = SharedDocument::query()
            ->with(['folder:id,name', 'cluster:id,code,name', 'uploader:id,name', 'updater:id,name'])
            ->latest();

        if ($request->filled('folder_id')) {
            $folderId = (int) $request->input('folder_id');
            $folder = DocumentFolder::find($folderId);
            if ($folder) {
                $lockedResponse = $accessService->ensureUnlocked($user, $folder);
                if ($lockedResponse !== null) {
                    return $lockedResponse;
                }
            }
            $query->where('folder_id', $folderId);
        } else {
            $accessibleFolderIds = DocumentFolder::query()
                ->get()
                ->filter(fn (DocumentFolder $folder) => $accessService->isUnlocked($user, $folder))
                ->pluck('id')
                ->all();

            $query->whereIn('folder_id', $accessibleFolderIds);
        }

        if ($request->filled('cluster_id')) {
            $query->where('cluster_id', (int) $request->input('cluster_id'));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->input('search'));
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('file_name', 'like', "%{$search}%");
            });
        }

        $paginator = $query->paginate($perPage);
        $documents = collect($paginator->items())
            ->map(fn (SharedDocument $doc) => $this->formatDocument($doc))
            ->values()
            ->all();

        return response()->json([
            'success' => true,
            'message' => 'Daftar dokumen bersama berhasil diambil.',
            'data' => $documents,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 200);
    }

    public function store(Request $request, DocumentFolderAccessService $accessService): JsonResponse
    {
        $user = $request->user();
        if (! $user->cluster_id) {
            return response()->json([
                'success' => false,
                'message' => 'Akun Anda belum terhubung dengan klaster.',
            ], 422);
        }

        $validated = $request->validate([
            'folder_id' => ['required', 'integer', 'exists:document_folders,id'],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:10240'],
        ], [
            'folder_id.required' => 'Folder tujuan wajib dipilih.',
            'folder_id.exists' => 'Folder tujuan tidak ditemukan.',
            'title.required' => 'Judul dokumen wajib diisi.',
            'file.required' => 'File dokumen wajib diunggah.',
            'file.mimes' => 'Format file harus PDF, DOC, DOCX, JPG, JPEG, atau PNG.',
            'file.max' => 'Ukuran file maksimal 10 MB.',
        ]);

        $targetFolder = DocumentFolder::find((int) $validated['folder_id']);
        if ($targetFolder) {
            $lockedResponse = $accessService->ensureUnlocked($user, $targetFolder);
            if ($lockedResponse !== null) {
                return $lockedResponse;
            }
        }

        $file = $request->file('file');
        $fileMeta = $this->extractValidatedFileMetadata($file);

        try {
            $storedPath = Storage::disk(self::STORAGE_DISK)->putFile(self::STORAGE_DIR, $file);
        } catch (Throwable $e) {
            Log::error('Gagal menyimpan file dokumen bersama.', [
                'error' => $e->getMessage(),
            ]);

            return $this->storageFailureResponse();
        }

        $storedFileAvailable = false;

        try {
            $storedFileAvailable = is_string($storedPath)
                && $storedPath !== ''
                && Storage::disk(self::STORAGE_DISK)->exists($storedPath);
        } catch (Throwable $e) {
            Log::error('Gagal memverifikasi file dokumen bersama.', [
                'error' => $e->getMessage(),
            ]);
        }

        if (! $storedFileAvailable) {
            if (is_string($storedPath) && $storedPath !== '') {
                $this->deleteStoredFile($storedPath);
            }

            Log::error('File dokumen bersama tidak tersedia setelah penyimpanan.', [
                'path' => is_string($storedPath) ? $storedPath : null,
            ]);

            return $this->storageFailureResponse();
        }

        try {
            $document = DB::transaction(function () use ($validated, $file, $fileMeta, $storedPath, $user, $request) {
                $doc = SharedDocument::create([
                    'folder_id' => $validated['folder_id'],
                    'cluster_id' => $user->cluster_id,
                    'title' => trim($validated['title']),
                    'description' => $validated['description'] ?? null,
                    'file_name' => $fileMeta['file_name'],
                    'file_path' => $storedPath,
                    'file_size' => (int) $file->getSize(),
                    'mime_type' => $fileMeta['mime_type'],
                    'uploaded_by' => $user->id,
                ]);

                ActivityLog::create([
                    'user_id' => $user->id,
                    'action' => 'create',
                    'module' => self::ACTIVITY_MODULE,
                    'description' => "Mengunggah dokumen bersama: {$doc->title}",
                    'subject_type' => SharedDocument::class,
                    'subject_id' => $doc->id,
                    'old_values' => null,
                    'new_values' => [
                        'folder_id' => $doc->folder_id,
                        'cluster_id' => $doc->cluster_id,
                        'title' => $doc->title,
                        'file_name' => $doc->file_name,
                        'file_size' => $doc->file_size,
                    ],
                    'ip_address' => $request->ip(),
                ]);

                return $doc;
            });
        } catch (Throwable $e) {
            $this->deleteStoredFile($storedPath);

            Log::error('Gagal menyimpan data dokumen bersama setelah file tersimpan.', [
                'error' => $e->getMessage(),
            ]);

            return $this->persistenceFailureResponse();
        }

        $document->load(['folder:id,name', 'cluster:id,code,name', 'uploader:id,name', 'updater:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Dokumen bersama berhasil diunggah.',
            'data' => $this->formatDocument($document),
        ], 201);
    }

    public function show(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $document = SharedDocument::query()
            ->with(['folder:id,parent_id,name,access_key_hash,key_version', 'cluster:id,code,name', 'uploader:id,name', 'updater:id,name'])
            ->find($id);

        if (! $document) {
            return response()->json([
                'success' => false,
                'message' => 'Dokumen bersama tidak ditemukan.',
            ], 404);
        }

        if ($document->folder) {
            $lockedResponse = $accessService->ensureUnlocked($request->user(), $document->folder);
            if ($lockedResponse !== null) {
                return $lockedResponse;
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Detail dokumen bersama berhasil diambil.',
            'data' => $this->formatDocument($document),
        ], 200);
    }

    public function update(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $document = SharedDocument::with('folder')->find($id);
        if (! $document) {
            return response()->json([
                'success' => false,
                'message' => 'Dokumen bersama tidak ditemukan.',
            ], 404);
        }

        $user = $request->user();
        if ($document->folder) {
            $lockedResponse = $accessService->ensureUnlocked($user, $document->folder);
            if ($lockedResponse !== null) {
                return $lockedResponse;
            }
        }

        $validated = $request->validate([
            'folder_id' => ['sometimes', 'required', 'integer', 'exists:document_folders,id'],
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['nullable', 'string'],
            'file' => ['nullable', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:10240'],
        ], [
            'folder_id.exists' => 'Folder tujuan tidak ditemukan.',
            'title.required' => 'Judul dokumen wajib diisi.',
            'file.mimes' => 'Format file harus PDF, DOC, DOCX, JPG, JPEG, atau PNG.',
            'file.max' => 'Ukuran file maksimal 10 MB.',
        ]);

        if (isset($validated['folder_id']) && (int) $validated['folder_id'] !== (int) $document->folder_id) {
            $targetFolder = DocumentFolder::find((int) $validated['folder_id']);
            if ($targetFolder) {
                $targetLockedResponse = $accessService->ensureUnlocked($user, $targetFolder);
                if ($targetLockedResponse !== null) {
                    return $targetLockedResponse;
                }
            }
        }
        $oldPath = $document->file_path;
        $newPath = null;
        $newFile = $request->file('file');
        $newFileMeta = null;

        if ($newFile) {
            $newFileMeta = $this->extractValidatedFileMetadata($newFile);

            try {
                $newPath = Storage::disk(self::STORAGE_DISK)->putFile(self::STORAGE_DIR, $newFile);
            } catch (Throwable $e) {
                Log::error('Gagal menyimpan file pengganti dokumen bersama.', [
                    'error' => $e->getMessage(),
                ]);

                return $this->storageFailureResponse();
            }

            $newFileAvailable = false;

            try {
                $newFileAvailable = is_string($newPath)
                    && $newPath !== ''
                    && Storage::disk(self::STORAGE_DISK)->exists($newPath);
            } catch (Throwable $e) {
                Log::error('Gagal memverifikasi file pengganti dokumen bersama.', [
                    'error' => $e->getMessage(),
                ]);
            }

            if (! $newFileAvailable) {
                if (is_string($newPath) && $newPath !== '') {
                    $this->deleteStoredFile($newPath);
                }

                Log::error('File pengganti dokumen bersama tidak tersedia setelah penyimpanan.', [
                    'path' => is_string($newPath) ? $newPath : null,
                ]);

                return $this->storageFailureResponse();
            }
        }

        $oldValues = [
            'folder_id' => $document->folder_id,
            'title' => $document->title,
            'description' => $document->description,
            'file_name' => $document->file_name,
            'file_size' => $document->file_size,
        ];

        try {
            DB::transaction(function () use ($document, $validated, $newFile, $newFileMeta, $newPath, $user, $oldValues, $request) {
                $updateData = [
                    'folder_id' => $validated['folder_id'] ?? $document->folder_id,
                    'title' => isset($validated['title']) ? trim($validated['title']) : $document->title,
                    'description' => array_key_exists('description', $validated) ? $validated['description'] : $document->description,
                    'updated_by' => $user->id,
                ];

                if ($newFile && $newFileMeta !== null && is_string($newPath) && $newPath !== '') {
                    $updateData['file_name'] = $newFileMeta['file_name'];
                    $updateData['file_path'] = $newPath;
                    $updateData['file_size'] = (int) $newFile->getSize();
                    $updateData['mime_type'] = $newFileMeta['mime_type'];
                }

                $document->update($updateData);

                ActivityLog::create([
                    'user_id' => $user->id,
                    'action' => 'update',
                    'module' => self::ACTIVITY_MODULE,
                    'description' => "Mengubah dokumen bersama: {$document->title}",
                    'subject_type' => SharedDocument::class,
                    'subject_id' => $document->id,
                    'old_values' => $oldValues,
                    'new_values' => [
                        'folder_id' => $document->folder_id,
                        'title' => $document->title,
                        'description' => $document->description,
                        'file_name' => $document->file_name,
                        'file_size' => $document->file_size,
                    ],
                    'ip_address' => $request->ip(),
                ]);
            });
        } catch (Throwable $e) {
            if (is_string($newPath) && $newPath !== '') {
                $this->deleteStoredFile($newPath);
            }

            Log::error('Gagal memperbarui data dokumen bersama setelah file baru tersimpan.', [
                'error' => $e->getMessage(),
            ]);

            return $this->persistenceFailureResponse();
        }

        if (is_string($newPath) && $newPath !== '' && $oldPath && $oldPath !== $newPath) {
            // Cleanup file lama berjalan setelah commit; kegagalannya tidak boleh
            // membatalkan perubahan database yang sudah berhasil.
            $this->deleteStoredFile($oldPath);
        }

        $document->load(['folder:id,name', 'cluster:id,code,name', 'uploader:id,name', 'updater:id,name']);

        return response()->json([
            'success' => true,
            'message' => 'Dokumen bersama berhasil diperbarui.',
            'data' => $this->formatDocument($document),
        ], 200);
    }

    public function destroy(Request $request, int $id, DocumentFolderAccessService $accessService): JsonResponse
    {
        $document = SharedDocument::with('folder')->find($id);
        if (! $document) {
            return response()->json([
                'success' => false,
                'message' => 'Dokumen bersama tidak ditemukan.',
            ], 404);
        }

        $user = $request->user();
        if ($document->folder) {
            $lockedResponse = $accessService->ensureUnlocked($user, $document->folder);
            if ($lockedResponse !== null) {
                return $lockedResponse;
            }
        }

        DB::transaction(function () use ($document, $user, $request) {
            $oldValues = [
                'folder_id' => $document->folder_id,
                'cluster_id' => $document->cluster_id,
                'title' => $document->title,
                'description' => $document->description,
                'file_name' => $document->file_name,
                'file_size' => $document->file_size,
            ];

            $document->delete();

            ActivityLog::create([
                'user_id' => $user->id,
                'action' => 'delete',
                'module' => self::ACTIVITY_MODULE,
                'description' => "Menghapus dokumen bersama: {$document->title}",
                'subject_type' => SharedDocument::class,
                'subject_id' => $document->id,
                'old_values' => $oldValues,
                'new_values' => null,
                'ip_address' => $request->ip(),
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Dokumen bersama berhasil dihapus.',
        ], 200);
    }

    public function download(Request $request, int $id, DocumentFolderAccessService $accessService): StreamedResponse|JsonResponse
    {
        $document = SharedDocument::with('folder')->find($id);
        if (! $document) {
            return response()->json([
                'success' => false,
                'message' => 'Dokumen bersama tidak ditemukan.',
            ], 404);
        }

        if ($document->folder) {
            $lockedResponse = $accessService->ensureUnlocked($request->user(), $document->folder);
            if ($lockedResponse !== null) {
                return $lockedResponse;
            }
        }

        if (! Storage::disk(self::STORAGE_DISK)->exists($document->file_path)) {
            return response()->json([
                'success' => false,
                'message' => 'File fisik dokumen tidak ditemukan.',
            ], 404);
        }

        return Storage::disk(self::STORAGE_DISK)->download($document->file_path, $document->file_name);
    }

    private function storageFailureResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Berkas dokumen gagal disimpan. Silakan coba lagi.',
        ], 500);
    }

    private function persistenceFailureResponse(): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Dokumen gagal diproses karena terjadi kesalahan pada server. Silakan coba lagi.',
        ], 500);
    }

    private function deleteStoredFile(string $path): bool
    {
        try {
            $deleted = Storage::disk(self::STORAGE_DISK)->delete($path);
        } catch (Throwable $e) {
            Log::warning('Gagal menghapus file dokumen bersama.', [
                'path' => $path,
                'error' => $e->getMessage(),
            ]);

            return false;
        }

        if (! $deleted) {
            Log::warning('File dokumen bersama tidak terhapus dari penyimpanan.', [
                'path' => $path,
            ]);
        }

        return (bool) $deleted;
    }

    private function formatDocument(SharedDocument $doc): array
    {
        return [
            'id' => $doc->id,
            'folder_id' => $doc->folder_id,
            'folder' => $doc->folder ? [
                'id' => $doc->folder->id,
                'name' => $doc->folder->name,
            ] : null,
            'cluster_id' => $doc->cluster_id,
            'cluster' => $doc->cluster ? [
                'id' => $doc->cluster->id,
                'code' => $doc->cluster->code,
                'name' => $doc->cluster->name,
            ] : null,
            'title' => $doc->title,
            'description' => $doc->description,
            'file_name' => $doc->file_name,
            'file_size' => $doc->file_size,
            'mime_type' => $doc->mime_type,
            'uploaded_by' => $doc->uploaded_by,
            'uploader' => $doc->uploader ? [
                'id' => $doc->uploader->id,
                'name' => $doc->uploader->name,
            ] : null,
            'updated_by' => $doc->updated_by,
            'updater' => $doc->updater ? [
                'id' => $doc->updater->id,
                'name' => $doc->updater->name,
            ] : null,
            'created_at' => $doc->created_at?->toISOString(),
            'updated_at' => $doc->updated_at?->toISOString(),
        ];
    }

    /**
     * Validate and normalize server-side file metadata before storage.
     *
     * @return array{file_name: string, mime_type: string}
     */
    private function extractValidatedFileMetadata(UploadedFile $file): array
    {
        $serverMimeType = $file->getMimeType();
        if (! is_string($serverMimeType) || trim($serverMimeType) === '' || mb_strlen($serverMimeType) > 150) {
            throw ValidationException::withMessages([
                'file' => ['Tipe MIME file tidak valid atau tidak dapat dideteksi.'],
            ]);
        }

        $rawName = str_replace('\\', '/', $file->getClientOriginalName());
        $baseName = basename($rawName);
        $cleanName = preg_replace('/[\x00-\x1F\x7F]/u', '', $baseName) ?? '';
        $cleanName = trim($cleanName);

        if ($cleanName === '') {
            throw ValidationException::withMessages([
                'file' => ['Nama file tidak valid.'],
            ]);
        }

        if (mb_strlen($cleanName) > 255) {
            $cleanName = mb_substr($cleanName, 0, 255);
        }

        return [
            'file_name' => $cleanName,
            'mime_type' => trim($serverMimeType),
        ];
    }
}
