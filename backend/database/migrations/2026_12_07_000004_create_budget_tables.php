<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create the budget and finance tables when they do not already exist.
     */
    public function up(): void
    {
        if (! Schema::hasTable('budgets')) {
            Schema::create('budgets', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->string('budget_code', 100)->nullable();
                $table->string('name', 200);
                $table->year('fiscal_year');
                $table->decimal('allocated_amount', 18, 2)->default(0.00);
                $table->text('description')->nullable();
                $table->unsignedBigInteger('created_by');
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('cluster_id', 'fk_budgets_cluster');
                $table->index('created_by', 'fk_budgets_creator');
                $table->index('fiscal_year', 'idx_budgets_year');

                $table->foreign('cluster_id', 'fk_budgets_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');
                $table->foreign('created_by', 'fk_budgets_creator')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('budget_requests')) {
            Schema::create('budget_requests', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('budget_id')->nullable();
                $table->unsignedBigInteger('cluster_id')->nullable();
                $table->unsignedBigInteger('requested_by');
                $table->string('request_number', 100)->nullable();
                $table->string('title', 255);
                $table->text('description')->nullable();
                $table->decimal('requested_amount', 18, 2);
                $table->string('status', 50)->default('draft');
                $table->timestamp('submitted_at')->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('budget_id', 'fk_budget_requests_budget');
                $table->index('cluster_id', 'fk_budget_requests_cluster');
                $table->index('requested_by', 'fk_budget_requests_user');
                $table->index('status', 'idx_budget_requests_status');

                $table->foreign('budget_id', 'fk_budget_requests_budget')
                    ->references('id')
                    ->on('budgets')
                    ->onDelete('set null');
                $table->foreign('cluster_id', 'fk_budget_requests_cluster')
                    ->references('id')
                    ->on('clusters')
                    ->onDelete('set null');
                $table->foreign('requested_by', 'fk_budget_requests_user')
                    ->references('id')
                    ->on('users');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('financial_transactions')) {
            Schema::create('financial_transactions', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('budget_id')->nullable();
                $table->unsignedBigInteger('request_id')->nullable();
                $table->unsignedBigInteger('recorded_by');
                $table->string('transaction_number', 100)->nullable();
                $table->string('transaction_type', 30);
                $table->date('transaction_date');
                $table->text('description');
                $table->decimal('amount', 18, 2);
                $table->string('evidence_file', 500)->nullable();
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->index('budget_id', 'fk_transactions_budget');
                $table->index('request_id', 'fk_transactions_request');
                $table->index('recorded_by', 'fk_transactions_recorder');
                $table->index('transaction_date', 'idx_transactions_date');
                $table->index('transaction_type', 'idx_transactions_type');

                $table->foreign('budget_id', 'fk_transactions_budget')
                    ->references('id')
                    ->on('budgets')
                    ->onDelete('set null');
                $table->foreign('recorded_by', 'fk_transactions_recorder')
                    ->references('id')
                    ->on('users');
                $table->foreign('request_id', 'fk_transactions_request')
                    ->references('id')
                    ->on('budget_requests')
                    ->onDelete('set null');

                $table->engine = 'InnoDB';
                $table->charset = 'utf8mb4';
                $table->collation = 'utf8mb4_unicode_ci';
            });
        }

        if (! Schema::hasTable('budget_realizations')) {
            Schema::create('budget_realizations', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('budget_id');
                $table->unsignedBigInteger('transaction_id');
                $table->unsignedBigInteger('verified_by')->nullable();
                $table->decimal('realization_amount', 18, 2);
                $table->date('realization_date');
                $table->text('notes')->nullable();
                $table->string('status', 50)->default('menunggu_verifikasi');
                $table->timestamp('created_at')->nullable()->useCurrent();
                $table->timestamp('updated_at')->nullable()->useCurrent()->useCurrentOnUpdate();

                $table->unique('transaction_id', 'unique_realization_transaction');
                $table->index('budget_id', 'fk_realizations_budget');
                $table->index('verified_by', 'fk_realizations_verifier');

                $table->foreign('budget_id', 'fk_realizations_budget')
                    ->references('id')
                    ->on('budgets');
                $table->foreign('transaction_id', 'fk_realizations_transaction')
                    ->references('id')
                    ->on('financial_transactions');
                $table->foreign('verified_by', 'fk_realizations_verifier')
                    ->references('id')
                    ->on('users')
                    ->onDelete('set null');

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
