<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the activity report and archive tables when they do not already exist.
     */
    public function up(): void
    {
        if (! Schema::hasTable('activity_reports')) {
            Schema::create('activity_reports', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('cluster_id');
                $table->unsignedBigInteger('created_by');
                $table->string('report_number', 100)->nullable();
                $table->string('title', 255);
                $table->date('activity_date');
                $table->date('period_start')->nullable();
                $table->date('period_end')->nullable();
                $table->string('location', 200)->nullable();
                $table->text('description')->nullable();
                $table->text('results')->nullable();
                $table->text('obstacles')->nullable();
                $table->text('follow_up')->nullable();
                $table->string('attachment_path', 500)->nullable();
                $table->string('status', 50)->default('draft');
                $table->timestamp('submitted_at')->nullable();
                $table->unsignedBigInteger('reviewed_by')->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->unsignedBigInteger('approved_by')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('created_by', 'fk_activity_reports_creator');
                $table->index('reviewed_by', 'fk_activity_reports_reviewer');
                $table->index('approved_by', 'fk_activity_reports_approver');
                $table->index('activity_date', 'idx_activity_reports_date');
                $table->index('status', 'idx_activity_reports_status');
                $table->index('cluster_id', 'idx_activity_reports_cluster');

                $table->foreign('approved_by', 'fk_activity_reports_approver')
                    ->references('id')
                    ->on('users')
                    ->onDelete('set null');
                $table->foreign('cluster_id', 'fk_activity_reports_cluster')
                    ->references('id')
                    ->on('clusters');
                $table->foreign('created_by', 'fk_activity_reports_creator')
                    ->references('id')
                    ->on('users');
                $table->foreign('reviewed_by', 'fk_activity_reports_reviewer')
                    ->references('id')
                    ->on('users')
                    ->onDelete('set null');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('archive_entries')) {
            Schema::create('archive_entries', function (Blueprint $table) {
                $table->id();
                $table->string('source_type', 100);
                $table->unsignedBigInteger('source_id');
                $table->string('archive_number', 100)->nullable();
                $table->string('archive_category', 150)->nullable();
                $table->text('archive_description')->nullable();
                $table->unsignedBigInteger('archived_by');
                $table->timestamp('archived_at')->useCurrent();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->index('archived_by', 'fk_archive_archived_by');
                $table->index(['source_type', 'source_id'], 'idx_archive_source');
                $table->index('archived_at', 'idx_archive_date');

                $table->foreign('archived_by', 'fk_archive_archived_by')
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
