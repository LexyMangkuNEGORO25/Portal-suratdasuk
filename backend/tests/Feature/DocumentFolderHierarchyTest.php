<?php

namespace Tests\Feature;

use App\Models\DocumentFolder;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Covers audit finding T-01 (circular folder hierarchy) without touching the
 * portal database.
 *
 * The test builds its own schema on the isolated in-memory SQLite connection
 * declared in phpunit.xml. The production baseline migrations use short index
 * names that MySQL scopes per table but SQLite scopes per database, so running
 * every migration here would fail on an index-name collision unrelated to this
 * feature. Migrations are intentionally left untouched.
 */
class DocumentFolderHierarchyTest extends TestCase
{
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->createSchema();

        $role = Role::create([
            'name' => 'admin',
            'display_name' => 'Admin',
            'description' => 'Admin untuk pengujian hierarki folder.',
        ]);

        $permissions = [
            'document_folder.view',
            'document_folder.create',
            'document_folder.update',
            'document_folder.delete',
        ];

        foreach ($permissions as $name) {
            $permission = Permission::create([
                'name' => $name,
                'display_name' => $name,
            ]);

            $role->permissions()->attach($permission->id);
        }

        $this->admin = User::create([
            'role_id' => $role->id,
            'cluster_id' => null,
            'name' => 'Admin Pengujian',
            'email' => 'admin-hierarchy@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);

        Sanctum::actingAs($this->admin);
    }

    public function test_folder_cannot_be_its_own_parent(): void
    {
        $folder = $this->createFolder('Folder A');

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder A',
            'parent_id' => $folder->id,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('parent_id');
    }

    public function test_folder_cannot_be_moved_below_its_direct_child(): void
    {
        $folderA = $this->createFolder('Folder A');
        $folderB = $this->createFolder('Folder B', $folderA);

        $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A',
            'parent_id' => $folderB->id,
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('parent_id');

        $this->assertNull($folderA->fresh()->parent_id);
    }

    public function test_folder_cannot_be_moved_below_its_grandchild(): void
    {
        $folderA = $this->createFolder('Folder A');
        $folderB = $this->createFolder('Folder B', $folderA);
        $folderC = $this->createFolder('Folder C', $folderB);

        $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A',
            'parent_id' => $folderC->id,
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('parent_id');

        $this->assertNull($folderA->fresh()->parent_id);
    }

    public function test_folder_can_be_moved_below_an_unrelated_folder(): void
    {
        $folderA = $this->createFolder('Folder A');
        $folderD = $this->createFolder('Folder D');

        $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A',
            'parent_id' => $folderD->id,
        ])
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertSame($folderD->id, $folderA->fresh()->parent_id);
    }

    public function test_folder_can_be_created_with_a_valid_parent(): void
    {
        $parent = $this->createFolder('Folder Induk');

        $this->postJson('/api/shared-document-folders', [
            'name' => 'Folder Anak',
            'parent_id' => $parent->id,
        ])
            ->assertStatus(201)
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('document_folders', [
            'name' => 'Folder Anak',
            'parent_id' => $parent->id,
        ]);
    }

    public function test_folder_can_be_created_at_the_maximum_depth(): void
    {
        $parent = $this->createFolderChain(9);

        $this->postJson('/api/shared-document-folders', [
            'name' => 'Level 10',
            'parent_id' => $parent->id,
        ])
            ->assertStatus(201)
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('document_folders', [
            'name' => 'Level 10',
            'parent_id' => $parent->id,
        ]);
    }

    public function test_folder_cannot_be_created_beyond_the_maximum_depth(): void
    {
        $parent = $this->createFolderChain(10);

        $this->postJson('/api/shared-document-folders', [
            'name' => 'Level 11',
            'parent_id' => $parent->id,
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('parent_id');

        $this->assertDatabaseMissing('document_folders', [
            'name' => 'Level 11',
        ]);
    }

    public function test_moving_a_subtree_beyond_the_maximum_depth_is_rejected(): void
    {
        $chain = $this->createFolderChain(9);
        $level8 = DocumentFolder::query()->where('name', 'Level 8')->firstOrFail();
        $level9 = $chain;

        $folderA = $this->createFolder('Folder A', $level8);
        $this->createFolder('Folder B', $folderA);

        $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A',
            'parent_id' => $level9->id,
        ])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('parent_id');

        $this->assertSame($level8->id, $folderA->fresh()->parent_id);
    }

    public function test_moving_a_subtree_is_allowed_when_it_still_fits_maximum_depth(): void
    {
        $chain = $this->createFolderChain(8);
        $level8 = $chain;

        $folderA = $this->createFolder('Folder A');
        $this->createFolder('Folder B', $folderA);

        $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A',
            'parent_id' => $level8->id,
        ])
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertSame($level8->id, $folderA->fresh()->parent_id);
        $this->assertSame(
            DocumentFolder::MAX_DEPTH,
            $this->findFolderByName('Folder B', $level8)->depth()
        );
    }

    public function test_unknown_parent_is_rejected_when_creating_a_folder(): void
    {
        $this->postJson('/api/shared-document-folders', [
            'name' => 'Folder Tanpa Induk Valid',
            'parent_id' => 999999,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('parent_id');
    }

    public function test_unknown_folder_returns_not_found_when_updating(): void
    {
        $this->putJson('/api/shared-document-folders/999999', [
            'name' => 'Folder Tidak Ada',
        ])
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_hierarchy_helpers_do_not_loop_forever_on_legacy_cycles(): void
    {
        $folderA = $this->createFolder('Folder A');
        $folderB = $this->createFolder('Folder B', $folderA);

        // Simulate legacy data that already contains a cycle.
        $folderA->update(['parent_id' => $folderB->id]);

        $this->assertGreaterThanOrEqual(2, $folderA->fresh()->depth());
        $this->assertContains($folderB->id, $folderA->fresh()->descendantIds());
    }

    /**
     * Build only the tables required by the folder endpoints on the isolated
     * in-memory database. Index names are left to Laravel defaults so they
     * cannot collide with each other as the production baseline migrations do
     * on SQLite.
     */
    private function createSchema(): void
    {
        Schema::create('clusters', function (Blueprint $table) {
            $table->id();
            $table->string('code', 10)->unique();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('display_name', 150);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('display_name', 150);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->timestamp('created_at')->nullable();
            $table->unique(['role_id', 'permission_id']);
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained('roles');
            $table->foreignId('cluster_id')->nullable()->constrained('clusters')->nullOnDelete();
            $table->string('name', 150);
            $table->string('email', 150)->unique();
            $table->string('password', 255);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('document_folders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('parent_id')
                ->nullable()
                ->constrained('document_folders')
                ->restrictOnDelete();
            $table->string('name', 150)->unique();
            $table->text('description')->nullable();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });

        Schema::create('shared_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('folder_id')->constrained('document_folders')->restrictOnDelete();
            $table->foreignId('cluster_id')->constrained('clusters')->restrictOnDelete();
            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->string('file_name', 255);
            $table->string('file_path', 500);
            $table->unsignedBigInteger('file_size');
            $table->string('mime_type', 150);
            $table->foreignId('uploaded_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 100);
            $table->string('module', 100);
            $table->text('description')->nullable();
            $table->string('subject_type', 100)->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->longText('old_values')->nullable();
            $table->longText('new_values')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->nullable();
            $table->index('module');
            $table->index('action');
            $table->index('created_at');
            $table->index(['subject_type', 'subject_id']);
        });
    }

    private function createFolder(string $name, ?DocumentFolder $parent = null): DocumentFolder
    {
        return DocumentFolder::create([
            'parent_id' => $parent?->id,
            'name' => $name,
            'description' => null,
            'created_by' => $this->admin->id,
        ]);
    }

    /**
     * Create a chain with the given number of levels and return its deepest folder.
     */
    private function createFolderChain(int $levels): DocumentFolder
    {
        $parent = null;

        for ($level = 1; $level <= $levels; $level++) {
            $parent = $this->createFolder("Level {$level}", $parent);
        }

        return $parent;
    }

    private function findFolderByName(string $name, DocumentFolder $from): DocumentFolder
    {
        $visited = [(int) $from->id => true];
        $queue = [$from];
        $index = 0;

        while ($index < count($queue)) {
            $folder = $queue[$index++];

            if ($folder->name === $name) {
                return $folder;
            }

            $children = DocumentFolder::query()
                ->where('parent_id', $folder->id)
                ->get();

            foreach ($children as $child) {
                if (isset($visited[(int) $child->id])) {
                    continue;
                }

                $visited[(int) $child->id] = true;
                $queue[] = $child;
            }
        }

        $this->fail("Folder {$name} tidak ditemukan pada subtree yang diuji.");
    }
}
