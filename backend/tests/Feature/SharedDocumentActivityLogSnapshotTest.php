<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\DocumentFolder;
use App\Models\Permission;
use App\Models\Role;
use App\Models\SharedDocument;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class SharedDocumentActivityLogSnapshotTest extends TestCase
{
    private User $user;
    private DocumentFolder $folder;

    protected function setUp(): void
    {
        parent::setUp();

        $this->createSchema();
        Storage::fake('local');

        $role = Role::create([
            'name' => 'kepala_klaster',
            'display_name' => 'Kepala Klaster',
            'description' => 'Kepala Klaster untuk pengujian snapshot ActivityLog.',
        ]);

        foreach ([
            'shared_document.view',
            'shared_document.create',
            'shared_document.update',
            'shared_document.delete',
            'shared_document.download',
        ] as $name) {
            $permission = Permission::create([
                'name' => $name,
                'display_name' => $name,
            ]);
            $role->permissions()->attach($permission->id);
        }

        $this->user = User::create([
            'role_id' => $role->id,
            'cluster_id' => 1,
            'name' => 'Kepala Klaster Uji',
            'email' => 'klaster-l01@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);

        $this->folder = DocumentFolder::create([
            'parent_id' => null,
            'name' => 'Folder Uji',
            'description' => null,
            'created_by' => $this->user->id,
        ]);

        Sanctum::actingAs($this->user);
    }

    public function test_upload_logs_complete_snapshot_without_file_path(): void
    {
        $file = UploadedFile::fake()->create('sop.pdf', 120, 'application/pdf');

        $response = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'SOP Pendaftaran',
            'description' => 'Dokumen SOP',
            'file' => $file,
        ]);

        $response->assertStatus(201);

        $log = ActivityLog::query()->where('action', 'create')->firstOrFail();
        $this->assertNull($log->old_values);
        $this->assertSame($this->folder->id, $log->new_values['folder_id']);
        $this->assertSame(1, $log->new_values['cluster_id']);
        $this->assertSame('SOP Pendaftaran', $log->new_values['title']);
        $this->assertSame('sop.pdf', $log->new_values['file_name']);
        $this->assertArrayHasKey('file_size', $log->new_values);
        $this->assertArrayNotHasKey('file_path', $log->new_values);
    }

    public function test_update_metadata_logs_complete_old_and_new_values(): void
    {
        $doc = $this->createDocument('Judul Lama', 'Deskripsi Lama', 'lama.pdf', 100);

        $response = $this->putJson("/api/shared-documents/{$doc->id}", [
            'title' => 'Judul Baru',
            'description' => 'Deskripsi Baru',
        ]);

        $response->assertStatus(200);

        $log = ActivityLog::query()->where('action', 'update')->firstOrFail();
        $this->assertSame('Judul Lama', $log->old_values['title']);
        $this->assertSame('Deskripsi Lama', $log->old_values['description']);
        $this->assertSame('lama.pdf', $log->old_values['file_name']);
        $this->assertSame(100, $log->old_values['file_size']);
        $this->assertArrayNotHasKey('file_path', $log->old_values);

        $this->assertSame('Judul Baru', $log->new_values['title']);
        $this->assertSame('Deskripsi Baru', $log->new_values['description']);
        $this->assertSame('lama.pdf', $log->new_values['file_name']);
        $this->assertSame(100, $log->new_values['file_size']);
        $this->assertArrayNotHasKey('file_path', $log->new_values);
    }

    public function test_replace_file_logs_old_and_new_file_name_and_size(): void
    {
        $doc = $this->createDocument('Judul', 'Deskripsi', 'lama.pdf', 100);
        $newFile = UploadedFile::fake()->create('baru.pdf', 250, 'application/pdf');

        $response = $this->putJson("/api/shared-documents/{$doc->id}", [
            'title' => 'Judul',
            'file' => $newFile,
        ]);

        $response->assertStatus(200);

        $log = ActivityLog::query()->where('action', 'update')->firstOrFail();
        $this->assertSame('lama.pdf', $log->old_values['file_name']);
        $this->assertSame(100, $log->old_values['file_size']);
        $this->assertSame('baru.pdf', $log->new_values['file_name']);
        $this->assertGreaterThan(100, $log->new_values['file_size']);
        $this->assertArrayNotHasKey('file_path', $log->old_values);
        $this->assertArrayNotHasKey('file_path', $log->new_values);
    }

    public function test_destroy_logs_all_six_fields_in_old_values_and_null_new_values(): void
    {
        $doc = $this->createDocument('Judul Hapus', 'Deskripsi Hapus', 'hapus.pdf', 512);

        $response = $this->deleteJson("/api/shared-documents/{$doc->id}");

        $response->assertStatus(200);

        $log = ActivityLog::query()->where('action', 'delete')->firstOrFail();
        $this->assertSame('arsip_dokumen_bersama', $log->module);
        $this->assertSame(SharedDocument::class, $log->subject_type);
        $this->assertSame($doc->id, $log->subject_id);
        $this->assertNull($log->new_values);

        $this->assertSame([
            'folder_id' => $this->folder->id,
            'cluster_id' => 1,
            'title' => 'Judul Hapus',
            'description' => 'Deskripsi Hapus',
            'file_name' => 'hapus.pdf',
            'file_size' => 512,
        ], $log->old_values);
        $this->assertArrayNotHasKey('file_path', $log->old_values);
    }

    public function test_destroy_rolls_back_when_activity_log_fails(): void
    {
        $doc = $this->createDocument('Judul Rollback', 'Deskripsi', 'rollback.pdf', 256);

        ActivityLog::creating(function (): void {
            throw new RuntimeException('Simulasi kegagalan ActivityLog');
        });

        $response = $this->deleteJson("/api/shared-documents/{$doc->id}");

        $response->assertStatus(500);
        $this->assertDatabaseHas('shared_documents', [
            'id' => $doc->id,
            'deleted_at' => null,
        ]);
    }

    private function createDocument(string $title, ?string $description, string $fileName, int $fileSize): SharedDocument
    {
        Storage::disk('local')->put("shared-documents/{$fileName}", 'dummy-content');

        return SharedDocument::create([
            'folder_id' => $this->folder->id,
            'cluster_id' => 1,
            'title' => $title,
            'description' => $description,
            'file_name' => $fileName,
            'file_path' => "shared-documents/{$fileName}",
            'file_size' => $fileSize,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->user->id,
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
