<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_fee_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->unsignedBigInteger('student_profile_id')->nullable();
            $table->decimal('original_amount', 12, 2);
            $table->decimal('adjusted_amount', 12, 2);
            $table->decimal('revised_payable_amount', 12, 2);
            $table->text('reason');
            $table->string('adjustment_type', 40)->default('lump_sum_settlement'); // lump_sum_settlement, partial_waiver, surcharge
            $table->string('status', 30)->default('pending'); // pending, approved, rejected, reversed
            $table->foreignId('proposed_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('reversed_at')->nullable();
            $table->foreignId('reversed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reversal_reason')->nullable();
            $table->string('approval_reference', 80)->nullable();
            $table->json('dues_snapshot')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'status']);
            $table->index(['institution_id', 'application_id']);
            $table->index(['proposed_by']);
            $table->index(['approved_by']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_fee_adjustments');
    }
};
