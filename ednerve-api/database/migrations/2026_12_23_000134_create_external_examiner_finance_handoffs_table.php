<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_examiner_finance_handoffs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assignment_id')->constrained('external_examiner_assignments')->restrictOnDelete();
            $table->foreignId('submission_id')->constrained('external_person_form_submissions')->restrictOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->restrictOnDelete();
            $table->decimal('amount', 12, 2)->default(0);
            $table->string('status', 24)->default('pending');
            $table->string('reference', 100)->unique();
            $table->string('payment_reference', 120)->nullable();
            $table->text('note')->nullable();
            $table->foreignId('handed_off_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handed_off_at')->nullable();
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'submission_id'], 'ext_exam_finance_submission_unique');
            $table->index(['institution_id', 'status'], 'ext_exam_finance_status_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_examiner_finance_handoffs');
    }
};
