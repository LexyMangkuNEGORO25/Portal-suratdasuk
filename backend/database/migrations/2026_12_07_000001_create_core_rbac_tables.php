<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the core RBAC tables when they do not already exist.
     *
     * This migration is a baseline for the existing database. Every table is
     * guarded with Schema::hasTable() so an existing table is never recreated.
     */
    public function up(): void
    {
        if (! Schema::hasTable('clusters')) {
            Schema::create('clusters', function (Blueprint $table) {
                $table->id();
                $table->string('code', 10);
                $table->string('name', 150);
                $table->text('description')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('code', 'code');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('roles')) {
            Schema::create('roles', function (Blueprint $table) {
                $table->id();
                $table->string('name', 100);
                $table->string('display_name', 150);
                $table->text('description')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('name', 'roles_name_unique');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('permissions')) {
            Schema::create('permissions', function (Blueprint $table) {
                $table->id();
                $table->string('name', 100);
                $table->string('display_name', 150);
                $table->text('description')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('name', 'permissions_name_unique');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('users')) {
            Schema::create('users', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('role_id');
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->string('name', 150);
                $table->string('email', 150);
                $table->string('password', 255);
                $table->boolean('is_active')->default(1);
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('email', 'email');
                $table->index('role_id', 'fk_users_role');
                $table->index('cluster_id', 'fk_users_cluster');

                $table->foreign('role_id', 'fk_users_role')
                    ->references('id')
                    ->on('roles');
                $table->foreign('cluster_id', 'fk_users_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('role_permissions')) {
            Schema::create('role_permissions', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('role_id');
                $table->unsignedBigInteger('permission_id');
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->unique(['role_id', 'permission_id'], 'unique_role_permission');
                $table->index('permission_id', 'fk_role_permissions_permission');

                $table->foreign('role_id', 'fk_role_permissions_role')
                    ->references('id')
                    ->on('roles')
                    ->onDelete('cascade');
                $table->foreign('permission_id', 'fk_role_permissions_permission')
                    ->references('id')
                    ->on('permissions')
                    ->onDelete('cascade');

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
