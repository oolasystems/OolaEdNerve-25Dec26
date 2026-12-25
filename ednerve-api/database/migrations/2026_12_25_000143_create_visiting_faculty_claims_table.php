<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_claims', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('appointment_id')->constrained('visiting_faculty_appointments')->cascadeOnDelete();
            $table->string('claim_type', 40)->default('honorarium'); // honorarium, ta_da, other_expenses, combined
            $table->string('period_from', 10)->nullable(); // YYYY-MM
            $table->string('period_to', 10)->nullable(); // YYYY-MM
            $table->integer('total_hours')->default(0);
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->decimal('tds_deduction', 10, 2)->default(0);
            $table->decimal('net_amount', 10, 2)->default(0);
            $table->string('status', 40)->default('draft'); // draft, submitted, verified, approved, paid, rejected
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('finance_handoff_id')->nullable()->constrained('external_examiner_finance_handoffs')->nullOnDelete();
            $table->text('submission_note')->nullable();
            $table->text('verification_note')->nullable();
            $table->text('approval_note')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'appointment_id']);
            $table->index(['appointment_id', 'status']);
            $table->index(['status']);
            $table->index(['finance_handoff_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_claims');
    }
};
