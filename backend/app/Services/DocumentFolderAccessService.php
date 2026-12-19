<?php

namespace App\Services;

use App\Models\DocumentFolder;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Throwable;

class DocumentFolderAccessService
{
    public const UNLOCK_TTL_SECONDS = 7200; // 2 hours

    public function resolveRootFolder(DocumentFolder $folder): DocumentFolder
    {
        return $folder->rootFolder();
    }

    public function requiresUnlock(DocumentFolder $folder): bool
    {
        try {
            foreach ($folder->ancestorChain() as $ancestor) {
                if (! $ancestor->isRoot() || $ancestor->hasAccessKey()) {
                    return true;
                }
            }

            return false;
        } catch (Throwable) {
            return true;
        }
    }

    public function isUnlocked(User $user, DocumentFolder $folder): bool
    {
        return $this->firstLockedAncestor($user, $folder) === null;
    }

    public function firstLockedAncestor(User $user, DocumentFolder $folder): ?DocumentFolder
    {
        try {
            $chain = $folder->ancestorChain();
        } catch (Throwable) {
            return $folder;
        }

        foreach ($chain as $ancestor) {
            if (! $ancestor->hasAccessKey()) {
                if ($ancestor->isRoot()) {
                    continue;
                }

                // Subfolder without access_key_hash is unconfigured (fail-closed).
                return $ancestor;
            }

            if (! $this->hasValidGrant($user, $ancestor)) {
                return $ancestor;
            }
        }

        return null;
    }

    public function verifyAndUnlock(User $user, DocumentFolder $folder, string $plainKey): bool
    {
        if (! $folder->hasAccessKey()) {
            return false;
        }

        $firstLocked = $this->firstLockedAncestor($user, $folder);
        if ($firstLocked === null || (int) $firstLocked->getKey() !== (int) $folder->getKey()) {
            return false;
        }

        if (! Hash::check($plainKey, (string) $folder->access_key_hash)) {
            return false;
        }

        $expiresAt = now()->addSeconds(self::UNLOCK_TTL_SECONDS);

        Cache::put(
            $this->cacheKey((int) $user->getKey(), (int) $folder->getKey()),
            [
                'key_version' => (int) ($folder->key_version ?? 1),
                'expires_at' => $expiresAt->timestamp,
            ],
            $expiresAt
        );

        return true;
    }

    public function revokeAllAccess(DocumentFolder $folder): void
    {
        $folder->key_version = ((int) ($folder->key_version ?? 1)) + 1;
        $folder->save();
    }

    public function ensureUnlocked(User $user, DocumentFolder $folder): ?JsonResponse
    {
        $lockedFolder = $this->firstLockedAncestor($user, $folder);
        if ($lockedFolder === null) {
            return null;
        }

        return response()->json([
            'message' => 'Folder terkunci. Masukkan kunci akses untuk melanjutkan.',
            'locked' => true,
            'root_folder_id' => (int) $lockedFolder->getKey(),
            'root_folder_name' => $lockedFolder->name,
        ], 423);
    }

    /**
     * Return IDs of root folders that are currently unlocked for the user.
     *
     * @param  iterable<int, DocumentFolder>  $rootFolders
     * @return array<int, int>
     */
    public function accessibleRootFolderIds(User $user, iterable $rootFolders): array
    {
        $ids = [];

        foreach ($rootFolders as $rootFolder) {
            if ($this->isUnlocked($user, $rootFolder)) {
                $ids[] = (int) $rootFolder->getKey();
            }
        }

        return $ids;
    }

    private function hasValidGrant(User $user, DocumentFolder $folder): bool
    {
        $grant = Cache::get($this->cacheKey((int) $user->getKey(), (int) $folder->getKey()));

        if (! is_array($grant)) {
            return false;
        }

        $expectedVersion = (int) ($folder->key_version ?? 1);
        $grantVersion = (int) ($grant['key_version'] ?? 0);
        $expiresAt = (int) ($grant['expires_at'] ?? 0);

        if ($grantVersion !== $expectedVersion) {
            return false;
        }

        if ($expiresAt <= now()->timestamp) {
            Cache::forget($this->cacheKey((int) $user->getKey(), (int) $folder->getKey()));

            return false;
        }

        return true;
    }

    private function cacheKey(int $userId, int $folderId): string
    {
        return "folder_unlock:{$userId}:{$folderId}";
    }
}
