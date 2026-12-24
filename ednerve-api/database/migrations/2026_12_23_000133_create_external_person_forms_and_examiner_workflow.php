<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_person_form_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('code', 80);
            $table->string('name', 180);
            $table->string('audience', 30)->default('external_examiner');
            $table->string('category', 40)->default('post_exam');
            $table->unsignedInteger('version')->default(1);
            $table->json('schema');
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['institution_id', 'code', 'version'], 'ext_form_template_version_unique');
            $table->index(['institution_id', 'audience', 'is_active'], 'ext_form_template_audience_idx');
        });

        Schema::create('external_person_form_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('template_id')->constrained('external_person_form_templates')->restrictOnDelete();
            $table->unsignedInteger('template_version');
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->foreignId('assignment_id')->nullable()->constrained('external_examiner_assignments')->nullOnDelete();
            $table->json('payload');
            $table->string('status', 24)->default('draft');
            $table->timestamp('submitted_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->text('review_note')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'external_person_id', 'status'], 'ext_form_submission_person_idx');
            $table->index(['institution_id', 'assignment_id'], 'ext_form_submission_assignment_idx');
        });

        Schema::create('external_examiner_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assignment_id')->constrained('external_examiner_assignments')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->string('document_type', 50);
            $table->string('original_name', 255);
            $table->string('storage_path');
            $table->string('mime_type', 120);
            $table->unsignedBigInteger('size_bytes');
            $table->string('status', 24)->default('submitted');
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->text('review_note')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'assignment_id', 'document_type'], 'ext_exam_doc_assignment_idx');
        });

        Schema::create('external_examiner_verifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assignment_id')->constrained('external_examiner_assignments')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->string('verification_type', 40);
            $table->string('status', 20)->default('pending');
            $table->text('note')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();
            $table->unique(['assignment_id', 'external_person_id', 'verification_type'], 'ext_exam_joint_verification_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_examiner_verifications');
        Schema::dropIfExists('external_examiner_documents');
        Schema::dropIfExists('external_person_form_submissions');
        Schema::dropIfExists('external_person_form_templates');
    }
};
