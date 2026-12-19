<?php

namespace Tests\Feature;

use App\Models\DocumentFolder;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentFolderParentScopedNameTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Role::firstOrCreate(
            ['name' => 'admin'],
            ['display_name' => 'Admin', 'description' => 'Admin fixture']
        );

        $this->seed(PermissionSeeder::class);
        $this->seed(RolePermissionSeeder::class);

        $adminRole = Role::where('name', 'admin')->firstOrFail();
        $this->admin = User::factory()->create([
            'role_id' => $adminRole->id,
            'is_active' => true,
        ]);
    }

    public function test_same_name_allowed_under_different_parents_and_ancestors(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', ['name' => 'CKG'])
            ->assertStatus(201);
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', ['name' => 'ILP'])
            ->assertStatus(201);

        $ckg = DocumentFolder::where('name', 'CKG')->firstOrFail();
        $ilp = DocumentFolder::where('name', 'ILP')->firstOrFail();

        // CKG -> Klaster 2
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $ckg->id,
                'name' => 'Klaster 2',
                'key' => 'kunci-1',
            ])
            ->assertStatus(201);

        // ILP -> Klaster 2
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $ilp->id,
                'name' => 'Klaster 2',
                'key' => 'kunci-2',
            ])
            ->assertStatus(201);

        $ckgKlaster2 = DocumentFolder::where('parent_id', $ckg->id)->where('name', 'Klaster 2')->firstOrFail();

        // CKG -> Klaster 2 -> Klaster 2 (same name as ancestor)
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $ckgKlaster2->id,
                'name' => 'Klaster 2',
                'key' => 'kunci-3',
            ])
            ->assertStatus(201);
    }

    public function test_duplicate_name_rejected_within_same_parent_and_root(): void
    {
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', ['name' => 'CKG'])
            ->assertStatus(201);

        // Duplicate root name
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', ['name' => 'CKG'])
            ->assertStatus(422);

        $ckg = DocumentFolder::where('name', 'CKG')->firstOrFail();

        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $ckg->id,
                'name' => 'Klaster 2',
                'key' => 'kunci-1',
            ])
            ->assertStatus(201);

        // Duplicate within same parent
        $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/shared-document-folders', [
                'parent_id' => $ckg->id,
                'name' => 'Klaster 2',
                'key' => 'kunci-2',
            ])
            ->assertStatus(422);
    }

    public function test_update_and_move_respect_target_parent_uniqueness(): void
    {
        $ckg = DocumentFolder::create(['name' => 'CKG', 'created_by' => $this->admin->id]);
        $ilp = DocumentFolder::create(['name' => 'ILP', 'created_by' => $this->admin->id]);
        $sub1 = DocumentFolder::create(['parent_id' => $ckg->id, 'name' => 'Klaster 2', 'created_by' => $this->admin->id]);
        DocumentFolder::create(['parent_id' => $ckg->id, 'name' => 'Klaster 3', 'created_by' => $this->admin->id]);

        // Edit without changing name succeeds
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$sub1->id}", [
                'name' => 'Klaster 2',
                'description' => 'Updated',
            ])
            ->assertOk();

        // Rename to existing sibling name fails (422)
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$sub1->id}", [
                'name' => 'Klaster 3',
            ])
            ->assertStatus(422);

        // Move to ILP (which doesn't have Klaster 2) succeeds
        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$sub1->id}", [
                'parent_id' => $ilp->id,
                'name' => 'Klaster 2',
            ])
            ->assertOk();

        // Create another Klaster 2 under CKG, then try moving sub1 back to CKG -> fails (422)
        DocumentFolder::create(['parent_id' => $ckg->id, 'name' => 'Klaster 2', 'created_by' => $this->admin->id]);

        $this->actingAs($this->admin, 'sanctum')
            ->putJson("/api/shared-document-folders/{$sub1->id}", [
                'parent_id' => $ckg->id,
                'name' => 'Klaster 2',
            ])
            ->assertStatus(422);
    }

    public function test_database_constraint_blocks_duplicate_root_even_without_controller_validation(): void
    {
        DocumentFolder::create(['name' => 'CKG', 'created_by' => $this->admin->id]);

        $this->expectException(QueryException::class);
        DocumentFolder::create(['name' => 'CKG', 'created_by' => $this->admin->id]);
    }
}
