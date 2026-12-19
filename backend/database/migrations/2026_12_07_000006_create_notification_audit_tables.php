<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the notification and audit tables when they do not already exist.
     */
    public function up(): void
    {
        if (! Schema::hasTable('notifications')) {
            Schema::create('notifications', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id');
                $table->unsignedBigInteger('actor_id')->nullable();
                $table->string('title', 200);
                $table->text('message');
                $table->string('notification_type', 100)->nullable();
                $table->string('reference_type', 100)->nullable();
                $table->unsignedBigInteger('reference_id')->nullable();
                $table->timestamp('read_at')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->index('actor_id', 'fk_notifications_actor');
                $table->index(['user_id', 'read_at'], 'idx_notifications_user_read');
                $table->index('created_at', 'idx_notifications_created');

                $table->foreign('actor_id', 'fk_notifications_actor')
                    ->references('id')
                    ->on('users')
                    ->onDelete('set null');
                $table->foreign('user_id', 'fk_notifications_user')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('activity_logs')) {
            Schema::create('activity_logs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('action', 100);
                $table->string('module', 100);
                $table->text('description')->nullable();
                $table->string('subject_type', 100)->nullable();
                $table->unsignedBigInteger('subject_id')->nullable();
                $oldValuesColumn = $table->longText('old_values')->nullable();
                $newValuesColumn = $table->longText('new_values')->nullable();

                if (in_array(Schema::getConnection()->getDriverName(), ['mysql', 'mariadb'], true)) {
                    $oldValuesColumn->collation('utf8mb4_bin');
                    $newValuesColumn->collation('utf8mb4_bin');
                }
                $table->string('ip_address', 45)->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->index('user_id', 'fk_activity_logs_user');
                $table->index('module', 'idx_activity_logs_module');
                $table->index('action', 'idx_activity_logs_action');
                $table->index('created_at', 'idx_activity_logs_created');
                $table->index(['subject_type', 'subject_id'], 'idx_activity_logs_subject');

                $table->foreign('user_id', 'fk_activity_logs_user')
                    ->references('id')
                    ->on('users')
                    ->onDelete('set null');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });

            if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
                DB::statement('ALTER TABLE `activity_logs` ADD CONSTRAINT `old_values` CHECK (json_valid(`old_values`))');
                DB::statement('ALTER TABLE `activity_logs` ADD CONSTRAINT `new_values` CHECK (json_valid(`new_values`))');
            }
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
