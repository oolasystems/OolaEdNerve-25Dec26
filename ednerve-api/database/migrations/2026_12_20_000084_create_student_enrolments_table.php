<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A student's programme-specific admission/enrolment history.
 *
 * student_profiles remains the single institution-level person/student record.
 * A student may have multiple student_enrolments over time (e.g. BCA followed
 * by MCA). Issued identifiers and academic-code snapshots belong to this row
 * and must not be recalculated when the student's academic context changes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_enrolments', function (Blueprint $table) {
            $table->engine = 'InnoDB';

            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('student_profile_id');

            // Provenance: one or both links may be null for migrated/legacy records.
            $table->unsignedBigInteger('admission_applicant_id')->nullable();
            $table->unsignedBigInteger('application_id')->nullable();

            // Academic placement for this particular admission.
            $table->unsignedBigInteger('programme_id');
            $table->unsignedBigInteger('academic_session_id');
            $table->unsignedBigInteger('academic_section_id')->nullable();
            $table->unsignedBigInteger('faculty_id')->nullable();
            $table->unsignedBigInteger('school_id')->nullable();
            $table->unsignedBigInteger('academic_unit_id')->nullable();

            // Issued identifiers are stored permanently on this enrolment.
            $table->string('enrolment_number', 60)->nullable();
            $table->string('prn', 60)->nullable();

            $table->string('status', 24)->default('active');
            $table->date('admitted_on')->nullable();
            $table->timestamp('enrolled_at')->nullable();
            $table->date('left_on')->nullable();

            // Immutable snapshots preserve the codes/rule used at issuance.
            $table->string('programme_code_snapshot', 50)->nullable();
            $table->string('faculty_code_snapshot', 50)->nullable();
            $table->string('school_code_snapshot', 50)->nullable();
            $table->string('department_code_snapshot', 50)->nullable();
            $table->json('identifier_rule_snapshot')->nullable();
            $table->json('identifier_components_snapshot')->nullable();
            $table->json('metadata')->nullable();

            $table->timestamps();

            $table->unique(
                ['institution_id', 'id'],
                'student_enrolments_institution_id_unique'
            );
            $table->unique(
                ['institution_id', 'enrolment_number'],
                'student_enrolments_enrolment_number_unique'
            );
            $table->unique(
                ['institution_id', 'prn'],
                'student_enrolments_prn_unique'
            );
            // A single successful application must not create duplicate enrolments.
            $table->unique(
                ['institution_id', 'application_id'],
                'student_enrolments_application_unique'
            );

            $table->foreign('institution_id', 'student_enrolments_institution_foreign')
                ->references('id')->on('institutions')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'student_profile_id'],
                'student_enrolments_profile_foreign'
            )->references(['institution_id', 'id'])
                ->on('student_profiles')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'admission_applicant_id'],
                'student_enrolments_applicant_foreign'
            )->references(['institution_id', 'id'])
                ->on('admission_applicants')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'application_id'],
                'student_enrolments_application_foreign'
            )->references(['institution_id', 'id'])
                ->on('applications')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'programme_id'],
                'student_enrolments_programme_foreign'
            )->references(['institution_id', 'id'])
                ->on('programmes')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'academic_session_id'],
                'student_enrolments_session_foreign'
            )->references(['institution_id', 'id'])
                ->on('academic_sessions')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'academic_section_id'],
                'student_enrolments_section_foreign'
            )->references(['institution_id', 'id'])
                ->on('academic_sections')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'faculty_id'],
                'student_enrolments_faculty_foreign'
            )->references(['institution_id', 'id'])
                ->on('faculties')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'school_id'],
                'student_enrolments_school_foreign'
            )->references(['institution_id', 'id'])
                ->on('schools')->restrictOnDelete();

            $table->foreign(
                ['institution_id', 'academic_unit_id'],
                'student_enrolments_academic_unit_foreign'
            )->references(['institution_id', 'id'])
                ->on('academic_units')->restrictOnDelete();

            $table->index(
                ['institution_id', 'student_profile_id', 'status'],
                'student_enrolments_student_status_index'
            );
            $table->index(
                ['institution_id', 'programme_id', 'academic_session_id'],
                'student_enrolments_programme_session_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_enrolments');
    }
};
