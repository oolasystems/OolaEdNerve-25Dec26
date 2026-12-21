
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Enrolled student profile; provenance snapshot from application.
 *
 * Composite unique (institution_id, id) supports institution-safe
 * foreign key relationships.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_profiles', function (Blueprint $table) {
            $table->engine = 'InnoDB';

            $table->id();

            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('user_id');

            $table->string('application_number', 40)->nullable();

            // Official institution-scoped student registration number.
            $table->string('registration_number', 40)->nullable();

            $table->unsignedBigInteger('programme_id')->nullable();
            $table->unsignedBigInteger('academic_session_id')->nullable();
            $table->unsignedBigInteger('academic_section_id')->nullable();

            $table->string('enrollment_status', 20)->default('current');

            $table->date('admitted_on')->nullable();
            $table->date('left_on')->nullable();

            $table->string('father_name', 120)->nullable();
            $table->string('mother_name', 120)->nullable();
            $table->date('dob')->nullable();
            $table->string('gender', 20)->nullable();
            $table->string('nationality', 40)->default('Indian');
            $table->string('category', 20)->default('General');

            $table->string('guardian_name', 120)->nullable();
            $table->string('guardian_relation', 40)->nullable();
            $table->string('guardian_phone', 30)->nullable();

            $table->text('address_line')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('pin_code', 12)->nullable();

            $table->text('remarks')->nullable();

            $table->timestamps();

            // Institution relationship
            $table->foreign('institution_id', 'sp_institution_foreign')
                ->references('id')
                ->on('institutions')
                ->restrictOnDelete();

            // Institution-scoped programme relationship
            $table->foreign(
                ['institution_id', 'programme_id'],
                'sp_institution_programme_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('programmes')
                ->restrictOnDelete();

            // Institution-scoped academic session relationship
            $table->foreign(
                ['institution_id', 'academic_session_id'],
                'sp_institution_session_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('academic_sessions')
                ->restrictOnDelete();

            // Institution-scoped academic section relationship
            $table->foreign(
                ['institution_id', 'academic_section_id'],
                'sp_institution_section_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('academic_sections')
                ->restrictOnDelete();

            // Institution-scoped user relationship
            $table->foreign(
                ['institution_id', 'user_id'],
                'sp_institution_user_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('users')
                ->cascadeOnDelete();

            // Unique constraints
            $table->unique(
                ['institution_id', 'user_id'],
                'sp_institution_user_unique'
            );

            $table->unique(
                ['institution_id', 'id'],
                'sp_institution_id_unique'
            );

            // Registration number must be unique within an institution.
            $table->unique(
                ['institution_id', 'registration_number'],
                'sp_institution_registration_unique'
            );

            // Supporting indexes
            $table->index(
                ['institution_id', 'enrollment_status'],
                'sp_institution_status_index'
            );

            $table->index(
                ['institution_id', 'programme_id'],
                'sp_institution_programme_index'
            );

            $table->index(
                ['institution_id', 'academic_session_id'],
                'sp_institution_session_index'
            );

            $table->index(
                ['institution_id', 'academic_section_id'],
                'sp_institution_section_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_profiles');
    }
};