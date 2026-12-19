<?php

namespace Tests\Feature;

use App\Models\Cluster;
use App\Models\DocumentFolder;
use App\Models\Role;
use App\Models\SharedDocument;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentFolderAccessKeyTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $kepalaKlaster;
    private Cluster $cluster;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(
            ['name' => 'admin'],
            ['display_name' => 'Admin', 'description' => 'Admin fixture for test']
        );
        Role::firstOrCreate(
            ['name' => 'kepala_klaster'],
            ['display_name' => 'Kepala Klaster', 'description' => 'Kepala Klaster fixture for test']
        );

        $this->seed(PermissionSeeder::class);
        $this->seed(RolePermissionSeeder::class);

        $adminRole = Role::where('name', 'admin')->firstOrFail();
        $kkRole = Role::where('name', 'kepala_klaster')->firstOrFail();

        $this->cluster = Cluster::create([
            'code' => 'K1',
            'name' => 'Klaster 1',
            'is_active' => true,
        ]);

        $this->admin = User::factory()->create([
            'role_id' => $adminRole->id,
            'is_active' => true,
        ]);

        $this->kepalaKlaster = User::factory()->create([
            'role_id' => $kkRole->id,
            'cluster_id' => $this->cluster->id,
            'is_active' => true,
        ]);
    }

    private function createLockedRootFolder(string $name, string $plainKey): DocumentFolder
    {
        $folder = new DocumentFolder([
            'name' => $name,
            'created_by' => $this->admin->id,
        ]);
        $folder->access_key_hash = Hash::make($plainKey);
        $folder->save();

        return $folder;
    }

    public function test_admin_can_set_access_key_and_hash_is_stored_and_hidden(): void
    {
        $root = DocumentFolder::create([
            'name' => 'CKG',
            'created_by' => $this->admin->id,
        ]);

        $response = $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$root->id}/access-key", [
                'key' => 'rahasia123',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.is_locked', true);

        $this->assertStringNotContainsString('rahasia123', $response->getContent());
        $this->assertStringNotContainsString('access_key_hash', $response->getContent());

        $root->refresh();
        $this->assertNotNull($root->access_key_hash);
        $this->assertNotEquals('rahasia123', $root->access_key_hash);
        $this->assertTrue(Hash::check('rahasia123', $root->access_key_hash));
    }

    public function test_admin_can_set_and_rotate_subfolder_key_but_cannot_reset_subfolder_key(): void
    {
        // Root without key
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', ['name' => 'CKG'])
            ->assertStatus(201);

        $root = DocumentFolder::where('name', 'CKG')->firstOrFail();

        // Subfolder without key is rejected (422)
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $root->id,
                'name' => 'ILP Tanpa Kunci',
            ])
            ->assertStatus(422);

        // Subfolder with key succeeds
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $root->id,
                'name' => 'ILP',
                'key' => 'kunci-ilp',
            ])
            ->assertStatus(201);

        $child = DocumentFolder::where('name', 'ILP')->firstOrFail();

        // Admin can rotate subfolder key
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$child->id}/access-key", [
                'key' => 'kunci-ilp-baru',
            ])
            ->assertOk()
            ->assertJsonPath('data.is_locked', true);

        // Admin cannot reset/delete subfolder key (422)
        $this->actingAs($this->admin, 'sanctum')
            ->deleteJson("/api/shared-document-folders/{$child->id}/access-key")
            ->assertStatus(422);
    }

    public function test_unlock_fails_with_wrong_key_and_succeeds_with_correct_key_including_subfolders(): void
    {
        $root = $this->createLockedRootFolder('CKG', 'kunci-ckg');
        $child = new DocumentFolder([
            'name' => 'ILP',
            'parent_id' => $root->id,
            'created_by' => $this->admin->id,
        ]);
        $child->access_key_hash = Hash::make('kunci-ilp');
        $child->save();

        // Before unlock: subfolder is hidden from folder list
        $beforeList = $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson('/api/shared-document-folders')
            ->assertOk();
        $beforeIds = collect($beforeList->json('data'))->pluck('id')->all();
        $this->assertContains($root->id, $beforeIds);
        $this->assertNotContains($child->id, $beforeIds);

        // Wrong key
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$root->id}/unlock", ['key' => 'salah123'])
            ->assertStatus(422);

        // Correct key for root, then correct key for subfolder
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$root->id}/unlock", ['key' => 'kunci-ckg'])
            ->assertOk()
            ->assertJsonPath('data.is_unlocked', true);

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$child->id}/unlock", ['key' => 'kunci-ilp'])
            ->assertOk()
            ->assertJsonPath('data.is_unlocked', true);

        // After unlock: subfolder is visible
        $afterList = $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson('/api/shared-document-folders')
            ->assertOk();
        $afterIds = collect($afterList->json('data'))->pluck('id')->all();
        $this->assertContains($child->id, $afterIds);
    }

    public function test_unlock_expires_after_two_hours_and_other_root_folders_remain_locked(): void
    {
        $ckg = $this->createLockedRootFolder('CKG', 'kunci-ckg');
        $other = $this->createLockedRootFolder('Lainnya', 'kunci-lain');

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'kunci-ckg'])
            ->assertOk();

        // Other root folder is still locked
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson("/api/shared-documents?folder_id={$other->id}")
            ->assertStatus(423);

        // Travel past 2 hours
        $this->travel(121)->minutes();

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson("/api/shared-documents?folder_id={$ckg->id}")
            ->assertStatus(423);
    }

    public function test_changing_or_resetting_key_revokes_previous_access(): void
    {
        $ckg = $this->createLockedRootFolder('CKG', 'kunci-lama');

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'kunci-lama'])
            ->assertOk();

        // Admin changes key -> revokes Kepala Klaster's access
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$ckg->id}/access-key", ['key' => 'kunci-baru'])
            ->assertOk();

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson("/api/shared-documents?folder_id={$ckg->id}")
            ->assertStatus(423);

        // Unlock with new key, then admin resets key -> revokes again (and folder becomes unlocked/no key)
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'kunci-baru'])
            ->assertOk();

        $this->actingAs($this->admin, 'sanctum')
            ->deleteJson("/api/shared-document-folders/{$ckg->id}/access-key")
            ->assertOk()
            ->assertJsonPath('data.is_locked', false);
    }

    public function test_rate_limiting_blocks_after_five_failed_attempts(): void
    {
        $ckg = $this->createLockedRootFolder('CKG', 'kunci-ckg');

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($this->kepalaKlaster, 'sanctum')
                ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'salah123'])
                ->assertStatus(422);
        }

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'salah123'])
            ->assertStatus(429);
    }

    public function test_document_endpoints_and_role_permissions_are_enforced(): void
    {
        Storage::fake('local');

        $ckg = $this->createLockedRootFolder('CKG', 'kunci-ckg');
        $ilp = new DocumentFolder([
            'name' => 'ILP',
            'parent_id' => $ckg->id,
            'created_by' => $this->admin->id,
        ]);
        $ilp->access_key_hash = Hash::make('kunci-ilp');
        $ilp->save();

        $filePath = Storage::disk('local')->putFile('shared-documents', UploadedFile::fake()->create('laporan.pdf', 100, 'application/pdf'));
        $doc = SharedDocument::create([
            'folder_id' => $ilp->id,
            'cluster_id' => $this->cluster->id,
            'title' => 'Laporan Rahasia',
            'file_name' => 'laporan.pdf',
            'file_path' => $filePath,
            'file_size' => 100,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->kepalaKlaster->id,
        ]);

        // Locked: index without folder_id must not leak document
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson('/api/shared-documents')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // Locked: show, download, store, update, destroy all return 423
        $this->actingAs($this->kepalaKlaster, 'sanctum')->getJson("/api/shared-documents/{$doc->id}")->assertStatus(423);
        $this->actingAs($this->kepalaKlaster, 'sanctum')->getJson("/api/shared-documents/{$doc->id}/download")->assertStatus(423);
        $this->actingAs($this->kepalaKlaster, 'sanctum')->postJson('/api/shared-documents', [
            'folder_id' => $ilp->id,
            'title' => 'Baru',
            'file' => UploadedFile::fake()->create('baru.pdf', 50, 'application/pdf'),
        ])->assertStatus(423);
        $this->actingAs($this->kepalaKlaster, 'sanctum')->putJson("/api/shared-documents/{$doc->id}", ['title' => 'Ubah'])->assertStatus(423);
        $this->actingAs($this->kepalaKlaster, 'sanctum')->deleteJson("/api/shared-documents/{$doc->id}")->assertStatus(423);

        // Role matrix preserved: Kepala Klaster cannot set/reset key or manage folders
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->putJson("/api/shared-document-folders/{$ckg->id}/access-key", ['key' => 'abc123'])
            ->assertStatus(403);

        // Unlock CKG then ILP -> Kepala Klaster can access, Admin still cannot upload/modify documents
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'kunci-ckg'])
            ->assertOk();
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ilp->id}/unlock", ['key' => 'kunci-ilp'])
            ->assertOk();

        $this->actingAs($this->kepalaKlaster, 'sanctum')->getJson("/api/shared-documents/{$doc->id}")->assertOk();
        $this->actingAs($this->kepalaKlaster, 'sanctum')->getJson("/api/shared-documents/{$doc->id}/download")->assertOk();

        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-documents', [
                'folder_id' => $ilp->id,
                'title' => 'Admin Upload',
                'file' => UploadedFile::fake()->create('admin.pdf', 50, 'application/pdf'),
            ])
            ->assertStatus(403);
    }

    public function test_accessing_document_in_locked_subfolder_returns_423_pointing_to_subfolder_even_after_parent_unlocked(): void
    {
        Storage::fake('local');

        $ckg = $this->createLockedRootFolder('CKG', 'kunci-ckg');
        $ilp = new DocumentFolder([
            'name' => 'ILP',
            'parent_id' => $ckg->id,
            'created_by' => $this->admin->id,
        ]);
        $ilp->access_key_hash = Hash::make('kunci-ilp');
        $ilp->save();

        $filePath = Storage::disk('local')->putFile('shared-documents', UploadedFile::fake()->create('laporan.pdf', 100, 'application/pdf'));
        $doc = SharedDocument::create([
            'folder_id' => $ilp->id,
            'cluster_id' => $this->cluster->id,
            'title' => 'Laporan ILP',
            'file_name' => 'laporan.pdf',
            'file_path' => $filePath,
            'file_size' => 100,
            'mime_type' => 'application/pdf',
            'uploaded_by' => $this->kepalaKlaster->id,
        ]);

        // Unlock CKG only
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ckg->id}/unlock", ['key' => 'kunci-ckg'])
            ->assertOk();

        // Accessing document in ILP still returns 423 pointing to ILP
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson("/api/shared-documents/{$doc->id}")
            ->assertStatus(423)
            ->assertJsonPath('root_folder_id', $ilp->id);

        // Unlock ILP -> document is now accessible
        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->postJson("/api/shared-document-folders/{$ilp->id}/unlock", ['key' => 'kunci-ilp'])
            ->assertOk();

        $this->actingAs($this->kepalaKlaster, 'sanctum')
            ->getJson("/api/shared-documents/{$doc->id}")
            ->assertOk();
    }
}
