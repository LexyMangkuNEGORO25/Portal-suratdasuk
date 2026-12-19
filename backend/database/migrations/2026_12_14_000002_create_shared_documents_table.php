<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('shared_documents')) {
            return;
        }

        Schema::create('shared_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('folder_id')
                ->constrained('document_folders')
                ->restrictOnDelete();
            $table->foreignId('cluster_id')
                ->constrained('clusters')
                ->restrictOnDelete();
            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->string('file_name', 255);
            $table->string('file_path', 500);
            $table->unsignedBigInteger('file_size');
            $table->string('mime_type', 150);
            $table->foreignId('uploaded_by')
                ->constrained('users')
                ->restrictOnDelete();
            $table->foreignId('updated_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        // Sengaja dibiarkan kosong demi keamanan data agar rollback tidak menghapus tabel/dokumen bersama.
    }
};
