<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_examiners', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->nullable()->constrained('external_person_profiles')->nullOnDelete();
            $table->string('examiner_type', 20)->default('external'); // internal | external
            $table->string('name', 180);
            $table->string('phone', 40)->nullable();
            $table->string('designation', 160)->nullable();
            $table->string('organisation', 180)->nullable();
            $table->string('department', 160)->nullable();
            $table->text('expertise')->nullable();
            $table->string('qualification', 255)->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('country', 100)->default('India');
            $table->text('bank_details')->nullable();
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique('external_person_id', 'external_examiner_person_unique');
            $table->index(['institution_id', 'examiner_type', 'is_active'], 'external_examiner_filter_idx');
        });

        Schema::create('external_examiner_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('examiner_id')->constrained('external_examiners')->cascadeOnDelete();
            $table->foreignId('exam_id')->nullable()->constrained('exams')->nullOnDelete();
            $table->string('assessment_type', 30); // practical | project | viva | dissertation | other
            $table->string('title', 180);
            $table->string('programme', 180)->nullable();
            $table->string('department', 160)->nullable();
            $table->date('scheduled_date')->nullable();
            $table->time('start_time')->nullable();
            $table->time('end_time')->nullable();
            $table->string('venue', 180)->nullable();
            $table->unsignedInteger('candidate_count')->default(0);
            $table->string('status', 24)->default('draft'); // draft, invited, accepted, declined, approved, completed, cancelled
            $table->timestamp('invited_at')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->text('response_note')->nullable();
            $table->date('proposed_date')->nullable();
            $table->time('proposed_start_time')->nullable();
            $table->time('proposed_end_time')->nullable();
            $table->timestamp('finalised_at')->nullable();
            $table->decimal('honorarium', 12, 2)->default(0);
            $table->decimal('ta_amount', 12, 2)->default(0);
            $table->decimal('da_amount', 12, 2)->default(0);
            $table->decimal('other_expenses', 12, 2)->default(0);
            $table->string('claim_status', 20)->default('not_submitted'); // not_submitted, submitted, verified, approved, paid, rejected
            $table->string('invoice_reference', 100)->nullable();
            $table->date('claim_submitted_at')->nullable();
            $table->date('paid_at')->nullable();
            $table->string('payment_reference', 120)->nullable();
            $table->text('remarks')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['institution_id', 'status', 'scheduled_date'], 'examiner_assignment_schedule_idx');
            $table->index(['institution_id', 'claim_status'], 'examiner_assignment_claim_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_examiner_assignments');
        Schema::dropIfExists('external_examiners');
    }
};
