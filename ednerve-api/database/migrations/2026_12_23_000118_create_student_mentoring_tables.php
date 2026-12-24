<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_mentor_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('mentor_user_id')->constrained('users')->restrictOnDelete();
            $table->string('assignment_type', 30);
            $table->unsignedInteger('workload_limit')->nullable();
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['institution_id', 'mentor_user_id', 'assignment_type', 'ends_on'], 'mentor_load_lookup');
            $table->index(['institution_id', 'student_profile_id', 'assignment_type', 'ends_on'], 'student_mentor_lookup');
        });

        Schema::create('student_guardians', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained()->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('relationship', 60);
            $table->string('phone', 40)->nullable();
            $table->string('email', 190)->nullable();
            $table->string('address')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_emergency_contact')->default(false);
            $table->boolean('contact_consent')->default(false);
            $table->timestamps();
            $table->index(['institution_id', 'student_profile_id'], 'student_guardian_lookup');
        });

        Schema::create('student_mentoring_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('mentor_user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->string('interaction_type', 30)->default('meeting');
            $table->dateTime('occurred_at');
            $table->string('subject', 180);
            $table->text('notes');
            $table->text('follow_up_action')->nullable();
            $table->date('follow_up_due_on')->nullable();
            $table->string('visibility', 20)->default('staff');
            $table->timestamps();
            $table->index(['institution_id', 'student_profile_id', 'occurred_at'], 'mentoring_record_history');
            $table->index(['institution_id', 'mentor_user_id', 'follow_up_due_on'], 'mentoring_follow_up');
        });

        Schema::create('student_interventions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('opened_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->string('category', 40);
            $table->string('severity', 20)->default('medium');
            $table->string('status', 20)->default('open');
            $table->string('title', 180);
            $table->text('description');
            $table->text('action_plan')->nullable();
            $table->date('review_due_on')->nullable();
            $table->dateTime('resolved_at')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'status', 'review_due_on'], 'intervention_review_queue');
            $table->index(['institution_id', 'student_profile_id'], 'student_intervention_lookup');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_interventions');
        Schema::dropIfExists('student_mentoring_records');
        Schema::dropIfExists('student_guardians');
        Schema::dropIfExists('student_mentor_assignments');
    }
};
