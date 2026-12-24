<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('finance_budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('financial_period_id')->constrained('financial_periods')->restrictOnDelete();
            $table->string('code', 40);
            $table->string('name', 160);
            $table->string('status', 20)->default('draft');
            $table->text('notes')->nullable();
            $table->foreignId('prepared_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('rejected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('rejected_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'code']);
            $table->index(['institution_id', 'financial_period_id', 'status']);
        });

        Schema::create('finance_budget_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('finance_budget_id')->constrained('finance_budgets')->cascadeOnDelete();
            $table->foreignId('finance_account_id')->constrained('finance_accounts')->restrictOnDelete();
            $table->decimal('allocated_amount', 15, 2);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['finance_budget_id', 'finance_account_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('finance_budget_lines');
        Schema::dropIfExists('finance_budgets');
    }
};
