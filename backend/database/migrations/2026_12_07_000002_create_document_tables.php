<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the document tables when they do not already exist.
     */
    public function up(): void
    {
        if (! Schema::hasTable('document_categories')) {
            Schema::create('document_categories', function (Blueprint $table) {
                $table->id();
                $table->string('name', 150);
                $table->text('description')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('name', 'name');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('documents')) {
            Schema::create('documents', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('category_id');
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->unsignedBigInteger('created_by');
                $table->string('document_number', 100)->nullable();
                $table->string('title', 255);
                $table->text('description')->nullable();
                $table->string('original_filename', 255)->nullable();
                $table->string('file_path', 500)->nullable();
                $table->string('status', 50)->default('draft');
                $table->timestamp('submitted_at')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->softDeletes();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('category_id', 'fk_documents_category');
                $table->index('created_by', 'fk_documents_creator');
                $table->index('status', 'idx_documents_status');
                $table->index('cluster_id', 'idx_documents_cluster');
                $table->index('created_at', 'idx_documents_created_at');

                $table->foreign('category_id', 'fk_documents_category')
                    ->references('id')
                    ->on('document_categories');
                $table->foreign('cluster_id', 'fk_documents_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');
                $table->foreign('created_by', 'fk_documents_creator')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('document_approvals')) {
            Schema::create('document_approvals', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('document_id');
                $table->unsignedBigInteger('reviewer_id');
                $table->string('stage', 50);
                $table->string('action', 50);
                $table->text('notes')->nullable();
                $table->timestamp('acted_at')->nullable()->useCurrent();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->index('reviewer_id', 'fk_document_approvals_reviewer');
                $table->index('document_id', 'idx_document_approvals_document');

                $table->foreign('document_id', 'fk_document_approvals_document')
                    ->references('id')
                    ->on('documents');
                $table->foreign('reviewer_id', 'fk_document_approvals_reviewer')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('document_archives')) {
            Schema::create('document_archives', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('document_id');
                $table->unsignedBigInteger('archived_by');
                $table->string('archive_location', 255)->nullable();
                $table->text('archive_note')->nullable();
                $table->timestamp('archived_at')->nullable()->useCurrent();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->unique('document_id', 'document_id');
                $table->index('archived_by', 'fk_archives_user');
                $table->index('archived_at', 'idx_archives_date');

                $table->foreign('document_id', 'fk_archives_document')
                    ->references('id')
                    ->on('documents');
                $table->foreign('archived_by', 'fk_archives_user')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }
    }

    /**
     * Baseline migrations intentionally do not drop existing tables.
     */
    public function down(): void
    {
        //
    }
};
