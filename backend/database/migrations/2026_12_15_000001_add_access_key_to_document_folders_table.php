<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('document_folders', function (Blueprint $table) {
            $table->string('access_key_hash')->nullable()->after('description');
            $table->unsignedInteger('key_version')->default(1)->after('access_key_hash');
            $table->timestamp('access_key_updated_at')->nullable()->after('key_version');
        });
    }

    public function down(): void
    {
        Schema::table('document_folders', function (Blueprint $table) {
            $table->dropColumn([
                'access_key_hash',
                'key_version',
                'access_key_updated_at',
            ]);
        });
    }
};
