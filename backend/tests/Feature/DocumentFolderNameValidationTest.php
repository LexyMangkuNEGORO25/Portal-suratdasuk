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

class DocumentFolderNameValidationTest extends TestCase
{
    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->createSchema();

        $role = Role::create([
            'name' => 'admin',
            'display_name' => 'Admin',
            'description' => 'Admin untuk pengujian validasi nama folder.',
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
            'cluster_id' => null,
            'name' => 'Admin Pengujian',
            'email' => 'admin-m01@example.test',
            'password' => 'password',
            'is_active' => true,
        ]);

        Sanctum::actingAs($this->admin);
    }

    public function test_create_trims_leading_and_trailing_spaces(): void
    {
        $response = $this->postJson('/api/shared-document-folders', [
            'name' => ' SOP ',
            'description' => 'Standar Operasional Prosedur',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'SOP');

        $this->assertDatabaseHas('document_folders', [
            'name' => 'SOP',
        ]);
    }

    public function test_create_rejects_whitespace_only_name_with_422(): void
    {
        $response = $this->postJson('/api/shared-document-folders', [
            'name' => '   ',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseCount('document_folders', 0);
    }

    public function test_create_rejects_empty_name_with_422(): void
    {
        $response = $this->postJson('/api/shared-document-folders', [
            'name' => '',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseCount('document_folders', 0);
    }

    public function test_create_rejects_duplicate_name_with_422(): void
    {
        $this->createFolder('SOP');

        $response = $this->postJson('/api/shared-document-folders', [
            'name' => 'SOP',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseCount('document_folders', 1);
    }

    public function test_create_rejects_duplicate_name_with_spaces_with_422(): void
    {
        $this->createFolder('SOP');

        $response = $this->postJson('/api/shared-document-folders', [
            'name' => ' SOP ',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseCount('document_folders', 1);
    }

    public function test_create_succeeds_for_distinct_folder_name(): void
    {
        $this->createFolder('SOP');

        $response = $this->postJson('/api/shared-document-folders', [
            'name' => 'SK',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'SK');

        $this->assertDatabaseCount('document_folders', 2);
    }

    public function test_update_succeeds_with_own_name_after_trim(): void
    {
        $folderA = $this->createFolder('SOP');

        $response = $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => ' SOP ',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'SOP');

        $this->assertDatabaseHas('document_folders', [
            'id' => $folderA->id,
            'name' => 'SOP',
        ]);
    }

    public function test_update_rejects_another_folders_name_with_422(): void
    {
        $this->createFolder('SOP');
        $folderB = $this->createFolder('SK');

        $response = $this->putJson("/api/shared-document-folders/{$folderB->id}", [
            'name' => 'SOP',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('document_folders', [
            'id' => $folderB->id,
            'name' => 'SK',
        ]);
    }

    public function test_update_rejects_another_folders_name_with_spaces_with_422(): void
    {
        $this->createFolder('SOP');
        $folderB = $this->createFolder('SK');

        $response = $this->putJson("/api/shared-document-folders/{$folderB->id}", [
            'name' => ' SOP ',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('document_folders', [
            'id' => $folderB->id,
            'name' => 'SK',
        ]);
    }

    public function test_update_rejects_whitespace_only_name_with_422(): void
    {
        $folderA = $this->createFolder('SOP');

        $response = $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => '   ',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('document_folders', [
            'id' => $folderA->id,
            'name' => 'SOP',
        ]);
    }

    public function test_update_description_without_changing_name_succeeds(): void
    {
        $folderA = $this->createFolder('SOP');

        $response = $this->putJson("/api/shared-document-folders/{$folderA->id}", [
            'name' => 'SOP',
            'description' => 'Deskripsi baru',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'SOP')
            ->assertJsonPath('data.description', 'Deskripsi baru');
    }

    public function test_update_without_parent_id_preserves_existing_parent(): void
    {
        $parent = $this->createFolder('Induk');
        $child = $this->createFolder('Anak', $parent);

        $response = $this->putJson("/api/shared-document-folders/{$child->id}", [
            'name' => 'Anak Baru',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Anak Baru')
            ->assertJsonPath('data.parent_id', $parent->id);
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
