<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Cluster;
use App\Models\DocumentFolder;
use App\Models\Permission;
use App\Models\Role;
use App\Models\SharedDocument;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

/**
 * Covers T-02: Activity Log for document folder CRUD.
 *
 * The test builds its own schema on the isolated in-memory SQLite connection
 * declared in phpunit.xml, following the same approach as the T-01 hierarchy
 * test. Migrations and the portal database are never touched.
 */
class DocumentFolderActivityLogTest extends TestCase
{
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->createSchema();

        $role = Role::create([
            'name' => 'admin',
            'display_name' => 'Admin',
            'description' => 'Admin untuk pengujian Activity Log folder.',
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
            'name' => 'Admin Activity Log',
            'email' => 'admin-folder-log@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);

        Sanctum::actingAs($this->admin);
    }

    protected function tearDown(): void
    {
        ActivityLog::flushEventListeners();

        parent::tearDown();
    }

    public function test_creating_folder_writes_one_activity_log(): void
    {
        $parent = $this->createFolder('Folder Induk');

        $response = $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.25'])
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $parent->id,
                'name' => 'Folder Log',
                'description' => 'Deskripsi folder log',
            ]);

        $response->assertStatus(201)->assertJsonPath('success', true);

        $this->assertSame(1, ActivityLog::query()->count());

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame('create', $log->action);
        $this->assertSame('arsip_dokumen_bersama', $log->module);
        $this->assertSame(DocumentFolder::class, $log->subject_type);
        $this->assertSame((int) $response->json('data.id'), (int) $log->subject_id);
        $this->assertSame($this->admin->id, $log->user_id);
        $this->assertSame('203.0.113.25', $log->ip_address);
        $this->assertNull($log->old_values);
        $this->assertSame([
            'parent_id' => $parent->id,
            'name' => 'Folder Log',
            'description' => 'Deskripsi folder log',
        ], $log->new_values);
        $this->assertStringContainsString('Folder Log', $log->description);
    }

    public function test_renaming_folder_records_old_and_new_values(): void
    {
        $folder = $this->createFolder('Nama Lama', null, 'Deskripsi Awal');

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Nama Baru',
        ])->assertStatus(200);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame('update', $log->action);
        $this->assertSame([
            'parent_id' => null,
            'name' => 'Nama Lama',
            'description' => 'Deskripsi Awal',
        ], $log->old_values);
        $this->assertSame([
            'parent_id' => null,
            'name' => 'Nama Baru',
            'description' => 'Deskripsi Awal',
        ], $log->new_values);
        $this->assertStringContainsString('Mengubah nama', $log->description);
    }

    public function test_moving_folder_records_old_and_new_parent_ids(): void
    {
        $target = $this->createFolder('Folder Tujuan');
        $folder = $this->createFolder('Folder Pindah');

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder Pindah',
            'parent_id' => $target->id,
        ])->assertStatus(200);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame('update', $log->action);
        $this->assertSame(null, $log->old_values['parent_id']);
        $this->assertSame($target->id, $log->new_values['parent_id']);
        $this->assertStringContainsString('Memindahkan folder', $log->description);
    }

    public function test_moving_folder_to_root_records_null_new_parent_id(): void
    {
        $parent = $this->createFolder('Folder Induk');
        $folder = $this->createFolder('Folder Anak', $parent);

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder Anak',
            'parent_id' => null,
        ])->assertStatus(200);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame($parent->id, $log->old_values['parent_id']);
        $this->assertNull($log->new_values['parent_id']);
        $this->assertStringContainsString('Memindahkan folder', $log->description);
    }

    public function test_deleting_folder_keeps_the_activity_log(): void
    {
        $parent = $this->createFolder('Folder Induk');
        $folder = $this->createFolder('Folder Hapus', $parent, 'Deskripsi Hapus');
        $folderId = $folder->id;

        $this->deleteJson("/api/shared-document-folders/{$folderId}")
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('document_folders', ['id' => $folderId]);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame('delete', $log->action);
        $this->assertSame(DocumentFolder::class, $log->subject_type);
        $this->assertSame($folderId, (int) $log->subject_id);
        $this->assertNull($log->new_values);
        $this->assertSame($folderId, $log->old_values['id']);
        $this->assertSame($parent->id, $log->old_values['parent_id']);
        $this->assertSame('Folder Hapus', $log->old_values['name']);
        $this->assertSame('Deskripsi Hapus', $log->old_values['description']);
        $this->assertSame($this->admin->id, $log->old_values['created_by']);
        $this->assertNotNull($log->old_values['created_at']);
        $this->assertStringContainsString('Folder Hapus', $log->description);
    }

    public function test_validation_failure_does_not_write_an_activity_log(): void
    {
        $folder = $this->createFolder('Folder Valid');

        $this->postJson('/api/shared-document-folders', [
            'name' => 'Folder Valid',
        ])->assertStatus(422);

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder Valid',
            'parent_id' => $folder->id,
        ])->assertStatus(422);

        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_unknown_folder_does_not_write_an_activity_log(): void
    {
        $this->putJson('/api/shared-document-folders/999999', [
            'name' => 'Folder Tidak Ada',
        ])->assertStatus(404);

        $this->deleteJson('/api/shared-document-folders/999999')
            ->assertStatus(404);

        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_deleting_folder_with_subfolder_does_not_write_an_activity_log(): void
    {
        $folder = $this->createFolder('Folder Induk');
        $this->createFolder('Folder Anak', $folder);

        $this->deleteJson("/api/shared-document-folders/{$folder->id}")
            ->assertStatus(422);

        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_deleting_folder_with_documents_does_not_write_an_activity_log(): void
    {
        $folder = $this->createFolder('Folder Dokumen');
        $this->createDocument($folder);

        $this->deleteJson("/api/shared-document-folders/{$folder->id}")
            ->assertStatus(422);

        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_activity_log_failure_rolls_back_folder_creation(): void
    {
        $this->failNextActivityLog();

        $this->withoutExceptionHandling();

        try {
            $this->postJson('/api/shared-document-folders', [
                'name' => 'Folder Gagal',
            ]);
            $this->fail('Pembuatan folder seharusnya dibatalkan ketika log gagal.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Simulasi kegagalan ActivityLog.', $exception->getMessage());
        }

        $this->assertDatabaseMissing('document_folders', ['name' => 'Folder Gagal']);
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_activity_log_failure_rolls_back_folder_update(): void
    {
        $folder = $this->createFolder('Nama Awal');

        $this->failNextActivityLog();

        $this->withoutExceptionHandling();

        try {
            $this->putJson("/api/shared-document-folders/{$folder->id}", [
                'name' => 'Nama Baru',
            ]);
            $this->fail('Perubahan folder seharusnya dibatalkan ketika log gagal.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Simulasi kegagalan ActivityLog.', $exception->getMessage());
        }

        $this->assertSame('Nama Awal', $folder->fresh()->name);
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_activity_log_failure_rolls_back_folder_deletion(): void
    {
        $folder = $this->createFolder('Folder Tetap');

        $this->failNextActivityLog();

        $this->withoutExceptionHandling();

        try {
            $this->deleteJson("/api/shared-document-folders/{$folder->id}");
            $this->fail('Penghapusan folder seharusnya dibatalkan ketika log gagal.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Simulasi kegagalan ActivityLog.', $exception->getMessage());
        }

        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_updating_folder_without_parent_id_preserves_the_old_parent(): void
    {
        $parent = $this->createFolder('Folder Induk');
        $folder = $this->createFolder('Folder Anak', $parent);

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder Anak Baru',
        ])->assertStatus(200);

        $this->assertSame($parent->id, $folder->fresh()->parent_id);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame($parent->id, $log->old_values['parent_id']);
        $this->assertSame($parent->id, $log->new_values['parent_id']);
    }

    public function test_updating_name_without_changing_parent_logs_the_same_parent_id(): void
    {
        $parent = $this->createFolder('Folder Induk');
        $folder = $this->createFolder('Folder Anak', $parent);

        $this->putJson("/api/shared-document-folders/{$folder->id}", [
            'name' => 'Folder Anak Baru',
            'parent_id' => $parent->id,
        ])->assertStatus(200);

        $log = ActivityLog::query()->firstOrFail();

        $this->assertSame($parent->id, $log->old_values['parent_id']);
        $this->assertSame($parent->id, $log->new_values['parent_id']);
        $this->assertSame('Folder Anak', $log->old_values['name']);
        $this->assertSame('Folder Anak Baru', $log->new_values['name']);
    }

    private function failNextActivityLog(): void
    {
        ActivityLog::creating(function (): void {
            throw new RuntimeException('Simulasi kegagalan ActivityLog.');
        });
    }

    private function createFolder(string $name, ?DocumentFolder $parent = null, ?string $description = null): DocumentFolder
    {
        return DocumentFolder::create([
            'parent_id' => $parent?->id,
            'name' => $name,
            'description' => $description,
            'created_by' => $this->admin->id,
        ]);
    }

    private function createDocument(DocumentFolder $folder): SharedDocument
    {
        $cluster = Cluster::create([
            'code' => 'TEST',
            'name' => 'Klaster Pengujian',
            'description' => null,
        ]);

        return SharedDocument::create([
            'folder_id' => $folder->id,
            'cluster_id' => $cluster->id,
            'title' => 'Dokumen Pengujian',
            'description' => null,
            'file_name' => 'dokumen-uji.pdf',
            'file_path' => 'shared-documents/dokumen-uji.pdf',
            'file_size' => 1024,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->admin->id,
            'updated_by' => null,
        ]);
    }

    /**
     * Build only the tables required by the folder endpoints and ActivityLog
     * on the isolated in-memory database.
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
}
