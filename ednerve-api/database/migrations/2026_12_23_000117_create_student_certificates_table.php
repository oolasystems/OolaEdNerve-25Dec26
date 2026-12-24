<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Student certificates issued by the institution
 * (bonafide, transcript, migration, character, etc.).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_certificates', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();

            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('student_profile_id');
            $table->unsignedBigInteger('issued_by')->nullable();

            $table->string('certificate_type', 40); // bonafide, transcript, migration, character, etc.
            $table->string('certificate_number', 60);
            $table->string('title', 200);
            $table->text('purpose')->nullable();
            $table->date('issued_on')->nullable();
            $table->string('status', 20)->default('issued'); // issued, revoked, expired
            $table->string('download_path', 500)->nullable();
            $table->unsignedBigInteger('revoked_by')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->text('revocation_reason')->nullable();

            $table->timestamps();

            $table->foreign('institution_id', 'sc_institution_foreign')
                ->references('id')->on('institutions')->restrictOnDelete();
            $table->foreign(
                ['institution_id', 'student_profile_id'],
                'sc_profile_foreign'
            )->references(['institution_id', 'id'])->on('student_profiles')->restrictOnDelete();
            $table->foreign('issued_by', 'sc_issued_by_foreign')
                ->references('id')->on('users')->nullOnDelete();
            $table->foreign('revoked_by', 'sc_revoked_by_foreign')
                ->references('id')->on('users')->nullOnDelete();

            $table->index(['institution_id', 'student_profile_id'], 'sc_student_index');
            $table->index(['institution_id', 'certificate_type'], 'sc_type_index');
            $table->index(['institution_id', 'status'], 'sc_status_index');
            $table->unique(
                ['institution_id', 'certificate_number'],
                'sc_institution_cert_number_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_certificates');
    }
};
