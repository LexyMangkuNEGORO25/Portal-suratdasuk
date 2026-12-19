<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DocumentFolder extends Model
{
    use HasFactory;

    /**
     * Maximum number of folder levels allowed in the hierarchy.
     * A root folder is at level 1.
     */
    public const MAX_DEPTH = 10;

    protected $table = 'document_folders';

    protected $fillable = [
        'parent_id',
        'name',
        'description',
        'created_by',
    ];

    protected $hidden = [
        'access_key_hash',
    ];

    protected function casts(): array
    {
        return [
            'key_version' => 'integer',
            'access_key_updated_at' => 'datetime',
        ];
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(DocumentFolder::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(DocumentFolder::class, 'parent_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(SharedDocument::class, 'folder_id');
    }

    /**
     * Calculate the depth of this folder. A root folder has depth 1.
     *
     * Traversal stops as soon as a folder is visited twice so that legacy
     * data containing a cycle can never cause an infinite loop.
     */
    public function depth(): int
    {
        $depth = 1;
        $visited = [(int) $this->getKey() => true];
        $parentId = $this->parent_id !== null ? (int) $this->parent_id : null;

        while ($parentId !== null) {
            if (isset($visited[$parentId])) {
                break;
            }

            $visited[$parentId] = true;

            $parent = static::query()
                ->select(['id', 'parent_id'])
                ->find($parentId);

            if (! $parent) {
                break;
            }

            $depth++;
            $parentId = $parent->parent_id !== null ? (int) $parent->parent_id : null;
        }

        return $depth;
    }

    /**
     * Calculate the height of this folder's subtree. A folder without
     * children has a height of 1.
     */
    public function subtreeHeight(): int
    {
        $height = 1;
        $visited = [(int) $this->getKey() => true];
        $queue = [[(int) $this->getKey(), 1]];
        $index = 0;

        while ($index < count($queue)) {
            [$folderId, $level] = $queue[$index++];
            $height = max($height, $level);

            $childIds = static::query()
                ->where('parent_id', $folderId)
                ->pluck('id');

            foreach ($childIds as $childId) {
                $childId = (int) $childId;

                if (isset($visited[$childId])) {
                    continue;
                }

                $visited[$childId] = true;
                $queue[] = [$childId, $level + 1];
            }
        }

        return $height;
    }

    /**
     * Return the IDs of every folder below this folder.
     *
     * @return array<int, int>
     */
    public function descendantIds(): array
    {
        $descendants = [];
        $visited = [(int) $this->getKey() => true];
        $queue = [(int) $this->getKey()];
        $index = 0;

        while ($index < count($queue)) {
            $folderId = $queue[$index++];

            $childIds = static::query()
                ->where('parent_id', $folderId)
                ->pluck('id');

            foreach ($childIds as $childId) {
                $childId = (int) $childId;

                if (isset($visited[$childId])) {
                    continue;
                }

                $visited[$childId] = true;
                $descendants[] = $childId;
                $queue[] = $childId;
            }
        }

        return $descendants;
    }

    public function isRoot(): bool
    {
        return $this->parent_id === null;
    }

    public function hasAccessKey(): bool
    {
        return $this->access_key_hash !== null && $this->access_key_hash !== '';
    }

    /**
     * Resolve the root folder of this folder by traversing parent_id with cycle protection.
     */
    public function rootFolder(): self
    {
        $current = $this;
        $visited = [(int) $current->getKey() => true];

        while ($current->parent_id !== null) {
            $parentId = (int) $current->parent_id;
            if (isset($visited[$parentId])) {
                break;
            }

            $visited[$parentId] = true;
            $parent = static::query()->find($parentId);

            if (! $parent) {
                break;
            }

            $current = $parent;
        }

        return $current;
    }

    public function rootFolderId(): int
    {
        return (int) $this->rootFolder()->getKey();
    }

    /**
     * Return the ordered ancestor chain from root down to this folder.
     *
     * @return array<int, self>
     *
     * @throws \RuntimeException If a cycle or broken parent reference is detected.
     */
    public function ancestorChain(): array
    {
        $chain = [$this];
        $visited = [(int) $this->getKey() => true];
        $current = $this;

        while ($current->parent_id !== null) {
            $parentId = (int) $current->parent_id;

            if (isset($visited[$parentId])) {
                throw new \RuntimeException('Siklus hierarki folder terdeteksi.');
            }

            $parent = static::query()->find($parentId);
            if (! $parent) {
                throw new \RuntimeException('Folder induk tidak ditemukan pada hierarki.');
            }

            $visited[$parentId] = true;
            array_unshift($chain, $parent);
            $current = $parent;
        }

        return $chain;
    }
}
