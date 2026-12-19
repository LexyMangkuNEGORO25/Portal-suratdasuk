<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Cluster;
use App\Models\DocumentFolder;
use App\Models\Permission;
use App\Models\Role;
use App\Models\SharedDocument;
use App\Models\User;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

/**
 * Covers audit finding H-02: shared document uploads and replacements must be
 * fail-closed when the private storage disk cannot store or confirm the file.
 *
 * The test builds its own schema on the isolated in-memory SQLite connection
 * declared in phpunit.xml, following the existing document folder tests. The
 * portal development database is never touched.
 */
class SharedDocumentControllerTest extends TestCase
{
    private Cluster $cluster;
    private User $user;
    private DocumentFolder $folder;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');

        $this->createSchema();
        $this->createUserWithPermissions();

        $this->folder = DocumentFolder::create([
            'parent_id' => null,
            'name' => 'Folder Dokumen Bersama',
            'description' => null,
            'created_by' => $this->user->id,
        ]);

        Sanctum::actingAs($this->user);
    }

    protected function tearDown(): void
    {
        ActivityLog::flushEventListeners();

        parent::tearDown();
    }

    public function test_upload_success_stores_the_file_and_creates_a_record_and_log(): void
    {
        $response = $this->post('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Dokumen Baru',
            'description' => 'Deskripsi dokumen baru',
            'file' => $this->pdf('dokumen-baru.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'Dokumen Baru');

        $document = SharedDocument::query()->sole();

        $this->assertStringStartsWith('shared-documents/', $document->file_path);
        $this->assertTrue(Storage::disk('local')->exists($document->file_path));
        $this->assertSame($this->cluster->id, $document->cluster_id);
        $this->assertSame($this->user->id, $document->uploaded_by);

        $log = ActivityLog::query()->sole();

        $this->assertSame('create', $log->action);
        $this->assertSame('arsip_dokumen_bersama', $log->module);
        $this->assertSame(SharedDocument::class, $log->subject_type);
        $this->assertSame($document->id, (int) $log->subject_id);
    }

    public function test_upload_storage_failure_creates_no_record_and_no_success_log(): void
    {
        $realDisk = $this->replaceDiskWithFailingWrites();

        $response = $this->post('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Dokumen Gagal',
            'file' => $this->pdf('dokumen-gagal.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(500)
            ->assertJsonPath('success', false)
            ->assertJsonMissingPath('data');

        $this->assertSame(0, SharedDocument::withTrashed()->count());
        $this->assertSame(0, ActivityLog::query()->count());
        $this->assertSame([], $realDisk->allFiles('shared-documents'));
    }

    public function test_upload_storage_failure_after_a_reported_path_does_not_create_a_record(): void
    {
        $realDisk = Storage::disk('local');
        $realDisk->put('shared-documents/sisa-lama.pdf', 'file lama');

        $disk = $this->createStub(Filesystem::class);
        $disk->method('putFile')->willReturn('shared-documents/dangling.pdf');
        $disk->method('exists')->willReturn(false);
        $disk->method('delete')->willReturn(true);

        Storage::set('local', $disk);

        $response = $this->post('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Dokumen Hilang',
            'file' => $this->pdf('dokumen-hilang.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(500)
            ->assertJsonPath('success', false);

        $this->assertSame(0, SharedDocument::withTrashed()->count());
        $this->assertSame(0, ActivityLog::query()->count());
        $this->assertSame(['shared-documents/sisa-lama.pdf'], $realDisk->allFiles('shared-documents'));
    }

    public function test_upload_transaction_failure_removes_the_new_file(): void
    {
        $this->failNextActivityLog();

        $response = $this->post('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Dokumen Rollback',
            'file' => $this->pdf('dokumen-rollback.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(500)
            ->assertJsonPath('success', false);

        $this->assertSame(0, SharedDocument::withTrashed()->count());
        $this->assertSame(0, ActivityLog::query()->count());
        $this->assertSame([], Storage::disk('local')->allFiles('shared-documents'));
    }

    public function test_file_replacement_success_updates_metadata_and_removes_the_old_file(): void
    {
        $document = $this->createExistingDocument();
        $oldPath = $document->file_path;

        $response = $this->put("/api/shared-documents/{$document->id}", [
            'title' => 'Judul Pengganti',
            'description' => 'Deskripsi pengganti',
            'file' => $this->pdf('pengganti.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'Judul Pengganti');

        $document->refresh();

        $this->assertSame('Judul Pengganti', $document->title);
        $this->assertSame('Deskripsi pengganti', $document->description);
        $this->assertSame('pengganti.pdf', $document->file_name);
        $this->assertNotSame($oldPath, $document->file_path);
        $this->assertTrue(Storage::disk('local')->exists($document->file_path));
        $this->assertFalse(Storage::disk('local')->exists($oldPath));

        $log = ActivityLog::query()->sole();

        $this->assertSame('update', $log->action);
        $this->assertSame('dokumen-lama.pdf', $log->old_values['file_name']);
        $this->assertSame('pengganti.pdf', $log->new_values['file_name']);
    }

    public function test_file_replacement_storage_failure_keeps_all_old_metadata_and_the_old_file(): void
    {
        $document = $this->createExistingDocument();
        $oldPath = $document->file_path;

        $realDisk = $this->replaceDiskWithFailingWrites();

        $response = $this->put("/api/shared-documents/{$document->id}", [
            'title' => 'Judul Gagal',
            'description' => 'Deskripsi gagal',
            'file' => $this->pdf('pengganti-gagal.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(500)
            ->assertJsonPath('success', false);

        $document->refresh();

        $this->assertSame('Judul Lama', $document->title);
        $this->assertSame('Deskripsi Lama', $document->description);
        $this->assertSame('dokumen-lama.pdf', $document->file_name);
        $this->assertSame($oldPath, $document->file_path);
        $this->assertTrue($realDisk->exists($oldPath));
        $this->assertSame([$oldPath], $realDisk->allFiles('shared-documents'));
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_file_replacement_transaction_failure_removes_the_new_file_and_keeps_the_old_file(): void
    {
        $document = $this->createExistingDocument();
        $oldPath = $document->file_path;

        $this->failNextActivityLog();

        $response = $this->put("/api/shared-documents/{$document->id}", [
            'title' => 'Judul Rollback',
            'file' => $this->pdf('pengganti-rollback.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(500)
            ->assertJsonPath('success', false);

        $document->refresh();

        $this->assertSame('Judul Lama', $document->title);
        $this->assertSame('dokumen-lama.pdf', $document->file_name);
        $this->assertSame($oldPath, $document->file_path);
        $this->assertTrue(Storage::disk('local')->exists($oldPath));
        $this->assertSame([$oldPath], Storage::disk('local')->allFiles('shared-documents'));
        $this->assertSame(0, ActivityLog::query()->count());
    }

    public function test_old_file_cleanup_failure_does_not_revert_the_successful_update(): void
    {
        $document = $this->createExistingDocument();
        $oldPath = $document->file_path;

        $realDisk = Storage::disk('local');

        $disk = $this->createStub(Filesystem::class);
        $disk->method('putFile')->willReturnCallback(
            fn (string $directory, UploadedFile $file) => $realDisk->putFile($directory, $file)
        );
        $disk->method('exists')->willReturnCallback(fn (string $path) => $realDisk->exists($path));
        $disk->method('delete')->willReturn(false);

        Storage::set('local', $disk);

        $response = $this->put("/api/shared-documents/{$document->id}", [
            'title' => 'Judul Setelah Cleanup Gagal',
            'file' => $this->pdf('pengganti-cleanup.pdf'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $document->refresh();

        $this->assertSame('Judul Setelah Cleanup Gagal', $document->title);
        $this->assertNotSame($oldPath, $document->file_path);
        $this->assertTrue($realDisk->exists($document->file_path));
        $this->assertTrue($realDisk->exists($oldPath));
        $this->assertSame(1, ActivityLog::query()->count());
    }

    public function test_update_without_a_new_file_updates_metadata_and_keeps_the_existing_file(): void
    {
        $document = $this->createExistingDocument();
        $oldPath = $document->file_path;

        $response = $this->putJson("/api/shared-documents/{$document->id}", [
            'title' => 'Judul Tanpa Ganti File',
            'description' => 'Deskripsi tanpa ganti file',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $document->refresh();

        $this->assertSame('Judul Tanpa Ganti File', $document->title);
        $this->assertSame('Deskripsi tanpa ganti file', $document->description);
        $this->assertSame($oldPath, $document->file_path);
        $this->assertSame('dokumen-lama.pdf', $document->file_name);
        $this->assertTrue(Storage::disk('local')->exists($oldPath));

        $log = ActivityLog::query()->sole();

        $this->assertSame('update', $log->action);
        $this->assertSame($document->id, (int) $log->subject_id);
    }

    private function createExistingDocument(): SharedDocument
    {
        $path = 'shared-documents/dokumen-lama.pdf';
        Storage::disk('local')->put($path, 'file lama');

        return SharedDocument::create([
            'folder_id' => $this->folder->id,
            'cluster_id' => $this->cluster->id,
            'title' => 'Judul Lama',
            'description' => 'Deskripsi Lama',
            'file_name' => 'dokumen-lama.pdf',
            'file_path' => $path,
            'file_size' => 9,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->user->id,
            'updated_by' => null,
        ]);
    }

    private function replaceDiskWithFailingWrites(): Filesystem
    {
        $realDisk = Storage::disk('local');

        $disk = $this->createStub(Filesystem::class);
        $disk->method('putFile')->willReturn(false);

        Storage::set('local', $disk);

        return $realDisk;
    }

    private function pdf(string $name): UploadedFile
    {
        $content = "%PDF-1.4\n"
            ."1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
            ."2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n"
            ."trailer\n<< /Root 1 0 R >>\n"
            ."%%EOF\n";

        return UploadedFile::fake()->createWithContent($name, $content);
    }

    private function failNextActivityLog(): void
    {
        ActivityLog::creating(function (): void {
            throw new RuntimeException('Simulasi kegagalan ActivityLog.');
        });
    }

    private function createUserWithPermissions(): void
    {
        $this->cluster = Cluster::create([
            'code' => 'K1',
            'name' => 'Klaster Pengujian',
            'description' => null,
        ]);

        $role = Role::create([
            'name' => 'kepala_klaster',
            'display_name' => 'Kepala Klaster',
            'description' => 'Kepala klaster untuk pengujian dokumen bersama.',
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
            'cluster_id' => $this->cluster->id,
            'name' => 'Kepala Klaster Pengujian',
            'email' => 'kepala-klaster-dokumen@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);
    }

    /**
     * Build only the tables required by the document endpoints and ActivityLog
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

    public function test_upload_uses_server_detected_mime_type_not_client_header(): void
    {
        $file = $this->pdf('dokumen.pdf');

        $response = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Uji MIME Server',
            'file' => $file,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('shared_documents', [
            'title' => 'Uji MIME Server',
            'mime_type' => $file->getMimeType(),
        ]);
    }

    public function test_upload_truncates_file_name_longer_than_255_chars_without_sql_error(): void
    {
        $longName = str_repeat('a', 260).'.pdf';
        $file = UploadedFile::fake()->create($longName, 100, 'application/pdf');

        $response = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Nama Panjang',
            'file' => $file,
        ]);

        $response->assertStatus(201);
        $doc = SharedDocument::query()->where('title', 'Nama Panjang')->firstOrFail();
        $this->assertSame(255, mb_strlen($doc->file_name));
    }

    public function test_upload_strips_path_components_and_control_chars_from_file_name(): void
    {
        $file = UploadedFile::fake()->create("..\\folder/sub\x00/aman.pdf", 100, 'application/pdf');

        $response = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Uji Path Traversal',
            'file' => $file,
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('shared_documents', [
            'title' => 'Uji Path Traversal',
            'file_name' => 'aman.pdf',
        ]);
    }

    public function test_upload_rejects_file_over_10mb(): void
    {
        $file = UploadedFile::fake()->create('besar.pdf', 10241, 'application/pdf');

        $response = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Terlalu Besar',
            'file' => $file,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('file');
    }

    public function test_replace_with_invalid_file_keeps_old_file_intact(): void
    {
        $oldFile = UploadedFile::fake()->create('lama.pdf', 100, 'application/pdf');
        $createRes = $this->postJson('/api/shared-documents', [
            'folder_id' => $this->folder->id,
            'title' => 'Dokumen Awal',
            'file' => $oldFile,
        ])->assertStatus(201);

        $docId = $createRes->json('data.id');
        $doc = SharedDocument::findOrFail($docId);
        $oldPath = $doc->file_path;

        $invalidNewFile = UploadedFile::fake()->create('terlalu-besar.pdf', 10241, 'application/pdf');

        $this->putJson("/api/shared-documents/{$docId}", [
            'title' => 'Dokumen Awal',
            'file' => $invalidNewFile,
        ])->assertStatus(422);

        $this->assertTrue(Storage::disk('local')->exists($oldPath));
    }

    public function test_index_uses_default_pagination_of_15_documents(): void
    {
        for ($i = 1; $i <= 18; $i++) {
            SharedDocument::create([
                'folder_id' => $this->folder->id,
                'cluster_id' => $this->cluster->id,
                'title' => "Dokumen {$i}",
                'description' => null,
                'file_name' => "doc-{$i}.pdf",
                'file_path' => "shared-documents/doc-{$i}.pdf",
                'file_size' => 100,
                'mime_type' => 'application/pdf',
                'uploaded_by' => $this->user->id,
            ]);
        }

        $response = $this->getJson('/api/shared-documents');

        $response->assertStatus(200)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 18);

        $this->assertIsArray($response->json('data'));
        $this->assertCount(15, $response->json('data'));
    }

    public function test_index_respects_custom_per_page_and_page_parameters(): void
    {
        for ($i = 1; $i <= 5; $i++) {
            SharedDocument::create([
                'folder_id' => $this->folder->id,
                'cluster_id' => $this->cluster->id,
                'title' => "Dokumen {$i}",
                'description' => null,
                'file_name' => "doc-{$i}.pdf",
                'file_path' => "shared-documents/doc-{$i}.pdf",
                'file_size' => 100,
                'mime_type' => 'application/pdf',
                'uploaded_by' => $this->user->id,
            ]);
        }

        $response = $this->getJson('/api/shared-documents?per_page=2&page=2');

        $response->assertStatus(200)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 3)
            ->assertJsonPath('meta.per_page', 2)
            ->assertJsonPath('meta.total', 5);

        $this->assertCount(2, $response->json('data'));
    }

    public function test_index_rejects_per_page_below_1_or_above_100(): void
    {
        $this->getJson('/api/shared-documents?per_page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/shared-documents?per_page=101')
            ->assertStatus(422)
            ->assertJsonValidationErrors('per_page');
    }

    public function test_index_combines_filters_with_pagination_and_handles_out_of_range_page(): void
    {
        for ($i = 1; $i <= 3; $i++) {
            SharedDocument::create([
                'folder_id' => $this->folder->id,
                'cluster_id' => $this->cluster->id,
                'title' => "Target {$i}",
                'description' => null,
                'file_name' => "target-{$i}.pdf",
                'file_path' => "shared-documents/target-{$i}.pdf",
                'file_size' => 100,
                'mime_type' => 'application/pdf',
                'uploaded_by' => $this->user->id,
            ]);
        }

        $filtered = $this->getJson("/api/shared-documents?folder_id={$this->folder->id}&cluster_id={$this->cluster->id}&search=Target&per_page=2&page=1");
        $filtered->assertStatus(200)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2);
        $this->assertCount(2, $filtered->json('data'));

        $outOfRange = $this->getJson('/api/shared-documents?per_page=2&page=99');
        $outOfRange->assertStatus(200)
            ->assertJsonPath('meta.current_page', 99)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data', []);
    }
}
