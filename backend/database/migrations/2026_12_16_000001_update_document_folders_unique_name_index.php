<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('document_folders', function (Blueprint $table) {
            $table->dropUnique('document_folders_name_unique');
            $table->unsignedBigInteger('parent_id_scope')
                ->storedAs('COALESCE(parent_id, 0)')
                ->after('parent_id');
            $table->unique(['parent_id_scope', 'name'], 'document_folders_parent_name_unique');
        });
    }

    public function down(): void
    {
        Schema::table('document_folders', function (Blueprint $table) {
            $table->dropUnique('document_folders_parent_name_unique');
            $table->dropColumn('parent_id_scope');
            $table->unique('name', 'document_folders_name_unique');
        });
    }
};
