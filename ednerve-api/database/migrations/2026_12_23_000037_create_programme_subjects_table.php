
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Semester x subject mapping per programme and curriculum group.
 *
 * Supports:
 * - Multiple curriculum groups (e.g. GROUP_A, GROUP_B).
 * - Programme-specific study year and semester allocation.
 * - Reuse of Subject Master records across curriculum groups.
 * - Optional credit and teaching-hour overrides.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('programme_subjects', function (Blueprint $table) {
            $table->id();

            $table->foreignId('institution_id')
                ->constrained('institutions')
                ->restrictOnDelete();

            $table->unsignedBigInteger('programme_id');
            $table->unsignedBigInteger('subject_id');

            // Academic placement
            $table->unsignedTinyInteger('study_year')->nullable();
            $table->unsignedTinyInteger('semester');

            // Curriculum identification
            $table->string('entry_type', 20)->default('regular');
            // regular | lateral_entry

            $table->string('curriculum_code', 40)->default('DEFAULT');
            // DEFAULT | GROUP_A | GROUP_B | institution-specific patterns

            // Teaching scheme (hours per week)
            $table->unsignedTinyInteger('lecture_hours')->default(0);
            $table->unsignedTinyInteger('tutorial_hours')->default(0);
            $table->unsignedTinyInteger('practical_hours')->default(0);
            $table->unsignedTinyInteger('experiential_hours')->default(0);

            // Examination and marking scheme
            $table->decimal('theory_marks', 7, 2)->nullable();
            $table->decimal('practical_marks', 7, 2)->nullable();
            $table->decimal('oral_marks', 7, 2)->nullable();

            // Course duration, e.g. internship duration
            $table->decimal('duration_weeks', 4, 1)->nullable();

            // Subject requirement and ordering
            $table->string('requirement_type', 20)->default('core');
            // core | elective

            $table->unsignedTinyInteger('position')->default(0);

            // Optional overrides
            $table->decimal('credit_override', 4, 1)->nullable();
            $table->unsignedSmallInteger('teaching_hours')->nullable();

            $table->string('status', 20)->default('active');

            $table->timestamps();

            // Tenant-safe programme relationship
            $table->foreign(
                ['institution_id', 'programme_id'],
                'ps_institution_programme_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('programmes')
                ->cascadeOnDelete();

            // Tenant-safe subject relationship
            $table->foreign(
                ['institution_id', 'subject_id'],
                'ps_institution_subject_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('subjects')
                ->restrictOnDelete();

            // Composite uniqueness
            $table->unique(
                ['institution_id', 'id'],
                'ps_institution_id_unique'
            );

            $table->unique(
                ['institution_id', 'programme_id', 'id'],
                'ps_institution_programme_id_unique'
            );

            // A subject may occur only once in a programme semester,
            // regardless of curriculum label/group. Subject master itself is
            // already unique by institution_id + code.
            $table->unique(
                ['institution_id', 'programme_id', 'subject_id', 'semester'],
                'ps_programme_subject_semester_unique'
            );

            // Programme semester lookup
            $table->index(
                ['institution_id', 'programme_id', 'semester'],
                'ps_institution_programme_semester_index'
            );

            // Curriculum, study year and semester lookup
            $table->index(
                [
                    'institution_id',
                    'programme_id',
                    'curriculum_code',
                    'study_year',
                    'semester'
                ],
                'ps_curriculum_year_semester_index'
            );

            // Curriculum entry type lookup
            $table->index(
                [
                    'institution_id',
                    'programme_id',
                    'entry_type',
                    'curriculum_code',
                    'semester'
                ],
                'ps_curriculum_lookup_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('programme_subjects');
    }
};
