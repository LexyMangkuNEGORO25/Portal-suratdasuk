<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'users';

    protected $fillable = [
        'role_id',
        'cluster_id',
        'name',
        'email',
        'password',
        'is_active',
    ];

    protected $hidden = [
        'password',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    public function cluster(): BelongsTo
    {
        return $this->belongsTo(Cluster::class, 'cluster_id');
    }

    public function createdDocumentFolders(): HasMany
    {
        return $this->hasMany(DocumentFolder::class, 'created_by');
    }

    public function uploadedSharedDocuments(): HasMany
    {
        return $this->hasMany(SharedDocument::class, 'uploaded_by');
    }

    public function updatedSharedDocuments(): HasMany
    {
        return $this->hasMany(SharedDocument::class, 'updated_by');
    }

    public function hasPermission(string $permission): bool
    {
        if (! $this->is_active) {
            return false;
        }

        return in_array($permission, $this->permissionNames(), true);
    }

    public function hasAnyPermission(array $permissions): bool
    {
        if (! $this->is_active || $permissions === []) {
            return false;
        }

        return count(array_intersect($permissions, $this->permissionNames())) > 0;
    }

    public function hasAllPermissions(array $permissions): bool
    {
        if (! $this->is_active || $permissions === []) {
            return false;
        }

        return count(array_diff($permissions, $this->permissionNames())) === 0;
    }

    private function permissionNames(): array
    {
        $this->loadMissing('role.permissions');

        return $this->role?->permissions?->pluck('name')->all() ?? [];
    }
}
