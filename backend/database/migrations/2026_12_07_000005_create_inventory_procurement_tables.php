<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the inventory and procurement tables when they do not already exist.
     */
    public function up(): void
    {
        if (! Schema::hasTable('inventory_items')) {
            Schema::create('inventory_items', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->string('item_code', 100);
                $table->string('item_name', 200);
                $table->string('category', 150)->nullable();
                $table->string('brand', 150)->nullable();
                $table->unsignedInteger('quantity')->default(0);
                $table->string('unit', 50)->nullable();
                $table->string('condition_status', 50)->default('baik');
                $table->string('location', 200)->nullable();
                $table->date('purchase_date')->nullable();
                $table->decimal('purchase_price', 18, 2)->nullable();
                $table->text('description')->nullable();
                $table->unsignedBigInteger('created_by');
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('item_code', 'item_code');
                $table->index('cluster_id', 'fk_inventory_cluster');
                $table->index('created_by', 'fk_inventory_creator');
                $table->index('item_name', 'idx_inventory_name');
                $table->index('condition_status', 'idx_inventory_condition');

                $table->foreign('cluster_id', 'fk_inventory_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');
                $table->foreign('created_by', 'fk_inventory_creator')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('procurements')) {
            Schema::create('procurements', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->unsignedBigInteger('budget_id')->nullable();
                $table->unsignedBigInteger('requested_by');
                $table->string('procurement_number', 100)->nullable();
                $table->string('title', 255);
                $table->text('description')->nullable();
                $table->decimal('estimated_amount', 18, 2)->default(0.00);
                $table->string('status', 50)->default('draft');
                $table->timestamp('submitted_at')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamp('received_at')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('cluster_id', 'fk_procurements_cluster');
                $table->index('budget_id', 'fk_procurements_budget');
                $table->index('requested_by', 'fk_procurements_requester');
                $table->index('status', 'idx_procurements_status');

                $table->foreign('budget_id', 'fk_procurements_budget')
                    ->references('id')
                    ->on('budgets')
                    ->onDelete('set null');
                $table->foreign('cluster_id', 'fk_procurements_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');
                $table->foreign('requested_by', 'fk_procurements_requester')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('procurement_items')) {
            Schema::create('procurement_items', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('procurement_id');
                $table->unsignedBigInteger('inventory_item_id')->nullable();
                $table->string('item_name', 200);
                $table->text('specification')->nullable();
                $table->unsignedInteger('quantity')->default(1);
                $table->string('unit', 50)->nullable();
                $table->decimal('estimated_price', 18, 2)->default(0.00);
                $table->decimal('actual_price', 18, 2)->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('procurement_id', 'fk_procurement_items_procurement');
                $table->index('inventory_item_id', 'fk_procurement_items_inventory');

                $table->foreign('inventory_item_id', 'fk_procurement_items_inventory')
                    ->references('id')
                    ->on('inventory_items')
                    ->onDelete('set null');
                $table->foreign('procurement_id', 'fk_procurement_items_procurement')
                    ->references('id')
                    ->on('procurements');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('inventory_movements')) {
            Schema::create('inventory_movements', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('inventory_item_id');
                $table->unsignedBigInteger('recorded_by');
                $table->string('movement_type', 50);
                $table->unsignedInteger('quantity')->default(1);
                $table->string('from_location', 200)->nullable();
                $table->string('to_location', 200)->nullable();
                $table->date('movement_date');
                $table->text('notes')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();

                $table->index('inventory_item_id', 'fk_movements_item');
                $table->index('recorded_by', 'fk_movements_user');
                $table->index('movement_date', 'idx_movements_date');

                $table->foreign('inventory_item_id', 'fk_movements_item')
                    ->references('id')
                    ->on('inventory_items');
                $table->foreign('recorded_by', 'fk_movements_user')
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
