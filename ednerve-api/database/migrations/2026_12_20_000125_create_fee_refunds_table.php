<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('fee_refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->foreignId('fee_payment_id')->constrained('fee_payments')->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained('student_profiles')->restrictOnDelete();
            $table->string('refund_number', 50)->unique();
            $table->decimal('amount', 10, 2);
            $table->text('reason');
            $table->string('status', 24)->default('pending_approval'); // pending_approval | approved | rejected | processed
            $table->foreignId('requested_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->string('refund_method', 24)->nullable();
            $table->string('transaction_reference', 120)->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->foreignId('processed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->index(['institution_id', 'status', 'created_at'], 'fee_refunds_institution_status_index');
            $table->index(['institution_id', 'fee_payment_id'], 'fee_refunds_payment_index');
        });
    }

    public function down(): void { Schema::dropIfExists('fee_refunds'); }
};
