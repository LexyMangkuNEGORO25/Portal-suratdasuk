<?php

namespace Tests\Unit;

use App\Models\DocumentFolder;
use App\Models\Role;
use App\Models\User;
use App\Services\DocumentFolderAccessService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Tests\TestCase;

class DocumentFolderAccessServiceTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private DocumentFolderAccessService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::firstOrCreate(
            ['name' => 'kepala_klaster'],
            ['display_name' => 'Kepala Klaster', 'description' => 'Unit test role']
        );

        $this->user = User::factory()->create([
            'role_id' => $role->id,
            'is_active' => true,
        ]);

        $this->service = new DocumentFolderAccessService();
    }

    private function makeFolder(string $name, ?int $parentId = null, ?string $plainKey = null): DocumentFolder
    {
        $folder = new DocumentFolder([
            'name' => $name,
            'parent_id' => $parentId,
            'created_by' => $this->user->id,
        ]);

        if ($plainKey !== null) {
            $folder->access_key_hash = Hash::make($plainKey);
        }

        $folder->save();

        return $folder;
    }

    public function test_ancestor_chain_returns_root_to_target_order(): void
    {
        $ckg = $this->makeFolder('CKG');
        $ilp = $this->makeFolder('ILP', $ckg->id, 'key-ilp');
        $laporan = $this->makeFolder('Laporan', $ilp->id, 'key-lap');

        $chain = $laporan->ancestorChain();
        $this->assertSame([$ckg->id, $ilp->id, $laporan->id], array_map(fn ($f) => $f->id, $chain));
    }

    public function test_ancestor_chain_throws_on_cycle_and_is_unlocked_fails_closed(): void
    {
        $a = $this->makeFolder('A');
        $b = $this->makeFolder('B', $a->id, 'key-b');

        $a->parent_id = $b->id;
        $a->save();

        $this->assertFalse($this->service->isUnlocked($this->user, $b->fresh()));

        $this->expectException(RuntimeException::class);
        $b->fresh()->ancestorChain();
    }

    public function test_root_without_key_is_unlocked_and_root_with_key_requires_grant(): void
    {
        $openRoot = $this->makeFolder('Umum');
        $lockedRoot = $this->makeFolder('CKG', null, 'key-ckg');

        $this->assertTrue($this->service->isUnlocked($this->user, $openRoot));
        $this->assertFalse($this->service->isUnlocked($this->user, $lockedRoot));

        $this->assertTrue($this->service->verifyAndUnlock($this->user, $lockedRoot, 'key-ckg'));
        $this->assertTrue($this->service->isUnlocked($this->user, $lockedRoot));
    }

    public function test_subfolder_without_key_is_unconfigured_and_cannot_be_accessed(): void
    {
        $root = $this->makeFolder('CKG');
        $unconfiguredChild = $this->makeFolder('LegacySub', $root->id, null);

        $this->assertFalse($this->service->isUnlocked($this->user, $unconfiguredChild));
        $this->assertSame($unconfiguredChild->id, $this->service->firstLockedAncestor($this->user, $unconfiguredChild)?->id);
        $this->assertFalse($this->service->verifyAndUnlock($this->user, $unconfiguredChild, 'anything'));
    }

    public function test_layered_unlock_order_and_sibling_isolation(): void
    {
        $ckg = $this->makeFolder('CKG', null, 'key-ckg');
        $ilp = $this->makeFolder('ILP', $ckg->id, 'key-ilp');
        $laporan = $this->makeFolder('Laporan', $ilp->id, 'key-lap');
        $sibling = $this->makeFolder('Program Lain', null, 'key-other');

        // Cannot unlock ILP while CKG is still locked
        $this->assertFalse($this->service->verifyAndUnlock($this->user, $ilp, 'key-ilp'));
        $this->assertSame($ckg->id, $this->service->firstLockedAncestor($this->user, $laporan)?->id);

        // Unlock CKG -> ILP -> Laporan in order
        $this->assertTrue($this->service->verifyAndUnlock($this->user, $ckg, 'key-ckg'));
        $this->assertSame($ilp->id, $this->service->firstLockedAncestor($this->user, $laporan)?->id);

        $this->assertTrue($this->service->verifyAndUnlock($this->user, $ilp, 'key-ilp'));
        $this->assertSame($laporan->id, $this->service->firstLockedAncestor($this->user, $laporan)?->id);

        $this->assertTrue($this->service->verifyAndUnlock($this->user, $laporan, 'key-lap'));
        $this->assertTrue($this->service->isUnlocked($this->user, $laporan));

        // Sibling remains locked
        $this->assertFalse($this->service->isUnlocked($this->user, $sibling));
    }

    public function test_grant_expires_after_two_hours(): void
    {
        $ckg = $this->makeFolder('CKG', null, 'key-ckg');
        $this->assertTrue($this->service->verifyAndUnlock($this->user, $ckg, 'key-ckg'));
        $this->assertTrue($this->service->isUnlocked($this->user, $ckg));

        $this->travel(121)->minutes();
        $this->assertFalse($this->service->isUnlocked($this->user, $ckg));
    }

    public function test_changing_ilp_key_revokes_ilp_and_laporan_without_revoking_ckg(): void
    {
        $ckg = $this->makeFolder('CKG', null, 'key-ckg');
        $ilp = $this->makeFolder('ILP', $ckg->id, 'key-ilp');
        $laporan = $this->makeFolder('Laporan', $ilp->id, 'key-lap');

        $this->assertTrue($this->service->verifyAndUnlock($this->user, $ckg, 'key-ckg'));
        $this->assertTrue($this->service->verifyAndUnlock($this->user, $ilp, 'key-ilp'));
        $this->assertTrue($this->service->verifyAndUnlock($this->user, $laporan, 'key-lap'));

        // Rotate ILP key
        $ilp->access_key_hash = Hash::make('key-ilp-baru');
        $this->service->revokeAllAccess($ilp);

        // CKG grant remains valid
        $this->assertTrue($this->service->isUnlocked($this->user, $ckg));
        // ILP and Laporan are now blocked at ILP
        $this->assertFalse($this->service->isUnlocked($this->user, $ilp));
        $this->assertFalse($this->service->isUnlocked($this->user, $laporan));
        $this->assertSame($ilp->id, $this->service->firstLockedAncestor($this->user, $laporan)?->id);
    }
}
