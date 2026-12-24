<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_examiner_signoffs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assignment_id')->constrained('external_examiner_assignments')->restrictOnDelete();
            $table->foreignId('submission_id')->nullable()->constrained('external_person_form_submissions')->nullOnDelete();
            $table->string('signatory_type', 24); // examiner | institution
            $table->foreignId('signatory_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('external_person_id')->nullable()->constrained('external_person_profiles')->nullOnDelete();
            $table->string('signoff_type', 40);
            $table->string('status', 20)->default('confirmed');
            $table->text('note')->nullable();
            $table->timestamp('signed_at')->nullable();
            $table->timestamps();
            $table->unique(['assignment_id', 'submission_id', 'signatory_type', 'signoff_type'], 'ext_exam_signoff_unique');
            $table->index(['institution_id', 'assignment_id'], 'ext_exam_signoff_assignment_idx');
        });

        Schema::create('external_examiner_audit_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assignment_id')->nullable()->constrained('external_examiner_assignments')->nullOnDelete();
            $table->foreignId('submission_id')->nullable()->constrained('external_person_form_submissions')->nullOnDelete();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('event', 80);
            $table->json('details')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['institution_id', 'created_at'], 'ext_exam_audit_institution_idx');
            $table->index(['institution_id', 'assignment_id'], 'ext_exam_audit_assignment_idx');
        });

        Schema::create('external_examiner_rate_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('assessment_type', 40);
            $table->decimal('honorarium_rate', 12, 2)->default(0);
            $table->decimal('ta_rate', 12, 2)->default(0);
            $table->decimal('da_rate', 12, 2)->default(0);
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['institution_id', 'assessment_type', 'is_active'], 'ext_exam_rate_lookup_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_examiner_rate_settings');
        Schema::dropIfExists('external_examiner_audit_events');
        Schema::dropIfExists('external_examiner_signoffs');
    }
};
