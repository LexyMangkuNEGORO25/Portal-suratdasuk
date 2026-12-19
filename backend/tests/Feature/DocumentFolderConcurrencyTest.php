<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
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

class DocumentFolderConcurrencyTest extends TestCase
{
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->createSchema();

        $role = Role::create([
            'name' => 'admin',
            'display_name' => 'Admin',
            'description' => 'Admin untuk pengujian transaksi dan locking folder.',
        ]);

        foreach (['document_folder.view', 'document_folder.create', 'document_folder.update', 'document_folder.delete'] as $name) {
            $permission = Permission::create([
                'name' => $name,
                'display_name' => $name,
            ]);

            $role->permissions()->attach($permission->id);
        }

        $this->admin = User::create([
            'role_id' => $role->id,
            'cluster_id' => 1,
            'name' => 'Admin Pengujian',
            'email' => 'admin-m02@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);

        Sanctum::actingAs($this->admin);
    }

    public function test_create_folder_with_valid_parent_succeeds(): void
    {
        $parent = $this->createFolder('Induk');

        $response = $this->postJson('/api/shared-document-folders', [
            'parent_id' => $parent->id,
            'name' => 'Anak',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.parent_id', $parent->id);

        $this->assertDatabaseHas('document_folders', [
            'name' => 'Anak',
            'parent_id' => $parent->id,
        ]);
    }

    public function test_create_folder_with_invalid_parent_is_rejected(): void
    {
        $response = $this->postJson('/api/shared-document-folders', [
            'parent_id' => 99999,
            'name' => 'Anak Yatim',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('parent_id');

        $this->assertDatabaseCount('document_folders', 0);
    }

    public function test_move_folder_creating_cycle_is_rejected_without_partial_changes(): void
    {
        $folderA = $this->createFolder('Folder A');
        $folderB = $this->createFolder('Folder B', $folderA);

        $response = $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'Folder A Diubah',
            'parent_id' => $folderB->id,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('document_folders', [
            'id' => $folderA->id,
            'name' => 'Folder A',
            'parent_id' => null,
        ]);
    }

    public function test_move_folder_exceeding_max_depth_is_rejected_without_partial_changes(): void
    {
        $current = $this->createFolder('Level 1');
        for ($i = 2; $i <= 10; $i++) {
            $current = $this->createFolder("Level {$i}", $current);
        }

        $extra = $this->createFolder('Extra');

        $response = $this->putJson("/api/shared-document-folders/{$extra->id}", [
            'name' => 'Extra Diubah',
            'parent_id' => $current->id,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('document_folders', [
            'id' => $extra->id,
            'name' => 'Extra',
            'parent_id' => null,
        ]);
    }

    public function test_destroy_folder_with_subfolder_is_rejected(): void
    {
        $parent = $this->createFolder('Induk');
        $this->createFolder('Anak', $parent);

        $response = $this->deleteJson("/api/shared-document-folders/{$parent->id}");

        $response->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('document_folders', ['id' => $parent->id]);
    }

    public function test_destroy_folder_with_active_document_is_rejected(): void
    {
        $folder = $this->createFolder('Berisi Dokumen');
        $this->createDocument($folder);

        $response = $this->deleteJson("/api/shared-document-folders/{$folder->id}");

        $response->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
    }

    public function test_destroy_folder_with_soft_deleted_document_is_rejected(): void
    {
        $folder = $this->createFolder('Berisi Dokumen Trashed');
        $doc = $this->createDocument($folder);
        $doc->delete();

        $response = $this->deleteJson("/api/shared-document-folders/{$folder->id}");

        $response->assertStatus(422)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
    }

    public function test_destroy_empty_folder_succeeds(): void
    {
        $folder = $this->createFolder('Kosong');

        $response = $this->deleteJson("/api/shared-document-folders/{$folder->id}");

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('document_folders', ['id' => $folder->id]);
    }

    public function test_activity_log_failure_rolls_back_folder_operation(): void
    {
        $folder = $this->createFolder('Folder Uji Rollback');

        ActivityLog::creating(function (): void {
            throw new RuntimeException('Simulasi kegagalan ActivityLog');
        });

        $response = $this->deleteJson("/api/shared-document-folders/{$folder->id}");

        $response->assertStatus(500);
        $this->assertDatabaseHas('document_folders', ['id' => $folder->id]);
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

    private function createDocument(DocumentFolder $folder): SharedDocument
    {
        return SharedDocument::create([
            'folder_id' => $folder->id,
            'cluster_id' => 1,
            'title' => 'Dokumen Uji',
            'description' => null,
            'file_name' => 'uji.pdf',
            'file_path' => 'shared-documents/uji.pdf',
            'file_size' => 1024,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->admin->id,
        ]);
    }

    private function createSchema(): void
    {
        Schema::dropIfExists('activity_logs');
        Schema::dropIfExists('shared_documents');
        Schema::dropIfExists('document_folders');
        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('users');
        Schema::dropIfExists('roles');

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('display_name', 150);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('role_id');
            $table->unsignedBigInteger('cluster_id')->nullable();
            $table->string('name', 150);
            $table->string('email', 150)->unique();
            $table->string('password');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->string('display_name', 150);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->unsignedBigInteger('role_id');
            $table->unsignedBigInteger('permission_id');
            $table->primary(['role_id', 'permission_id']);
        });

        Schema::create('document_folders', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('parent_id')->nullable();
            $table->string('name', 150)->unique();
            $table->text('description')->nullable();
            $table->unsignedBigInteger('created_by');
            $table->timestamps();
        });

        Schema::create('shared_documents', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('folder_id');
            $table->unsignedBigInteger('cluster_id');
            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->string('file_name', 255);
            $table->string('file_path', 500);
            $table->unsignedBigInteger('file_size');
            $table->string('mime_type', 150);
            $table->unsignedBigInteger('uploaded_by');
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('action', 50);
            $table->string('module', 100);
            $table->text('description')->nullable();
            $table->string('subject_type', 150)->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }
}
