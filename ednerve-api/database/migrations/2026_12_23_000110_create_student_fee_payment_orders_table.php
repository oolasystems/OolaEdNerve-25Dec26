<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('student_fee_payment_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained('student_profiles')->restrictOnDelete();
            $table->string('order_number', 60);
            $table->string('provider_order_reference', 100)->unique();
            $table->json('due_allocations');
            $table->unsignedBigInteger('amount_paise');
            $table->char('currency', 3)->default('INR');
            $table->string('status', 20)->default('created');
            $table->string('provider_payment_reference', 100)->nullable()->unique();
            $table->string('receipt_number', 50)->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'order_number'], 'student_fee_order_number_unique');
            $table->index(['institution_id', 'student_profile_id', 'status'], 'student_fee_order_student_status_index');
        });
    }
    public function down(): void { Schema::dropIfExists('student_fee_payment_orders'); }
};
