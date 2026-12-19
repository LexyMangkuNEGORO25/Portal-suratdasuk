<?php

namespace Tests\Feature;

use Tests\TestCase;

class SharedDocumentRouteConstraintTest extends TestCase
{
    public function test_non_numeric_id_returns_404_on_all_six_routes(): void
    {
        $this->putJson('/api/shared-document-folders/abc', ['name' => 'Test'])->assertStatus(404);
        $this->deleteJson('/api/shared-document-folders/abc')->assertStatus(404);
        $this->getJson('/api/shared-documents/abc')->assertStatus(404);
        $this->putJson('/api/shared-documents/abc', ['title' => 'Test'])->assertStatus(404);
        $this->deleteJson('/api/shared-documents/abc')->assertStatus(404);
        $this->getJson('/api/shared-documents/abc/download')->assertStatus(404);
    }

    public function test_numeric_id_is_not_rejected_by_route_constraint(): void
    {
        // Tanpa autentikasi, route yang lolos constraint akan mengenai middleware auth (401), bukan 404 dari router.
        $this->putJson('/api/shared-document-folders/1', ['name' => 'Test'])->assertStatus(401);
        $this->deleteJson('/api/shared-document-folders/1')->assertStatus(401);
        $this->getJson('/api/shared-documents/1')->assertStatus(401);
        $this->putJson('/api/shared-documents/1', ['title' => 'Test'])->assertStatus(401);
        $this->deleteJson('/api/shared-documents/1')->assertStatus(401);
        $this->getJson('/api/shared-documents/1/download')->assertStatus(401);
    }
}
