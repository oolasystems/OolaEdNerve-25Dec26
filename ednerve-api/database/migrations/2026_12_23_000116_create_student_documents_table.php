<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Student document vault — institution-scoped uploaded documents
 * (bonafide applications, transcripts, ID proofs, etc.).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_documents', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();

            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('student_profile_id');
            $table->unsignedBigInteger('uploaded_by')->nullable();

            $table->string('document_type', 40); // bonafide, transcript, id_proof, etc.
            $table->string('original_filename', 255);
            $table->string('storage_path', 500);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size_bytes')->nullable();
            $table->string('verification_status', 20)->default('pending'); // pending, verified, rejected
            $table->text('verification_remarks')->nullable();
            $table->unsignedBigInteger('verified_by')->nullable();
            $table->timestamp('verified_at')->nullable();

            $table->timestamps();

            $table->foreign('institution_id', 'sd_institution_foreign')
                ->references('id')->on('institutions')->restrictOnDelete();
            $table->foreign(
                ['institution_id', 'student_profile_id'],
                'sd_profile_foreign'
            )->references(['institution_id', 'id'])->on('student_profiles')->restrictOnDelete();
            $table->foreign('uploaded_by', 'sd_uploaded_by_foreign')
                ->references('id')->on('users')->nullOnDelete();
            $table->foreign('verified_by', 'sd_verified_by_foreign')
                ->references('id')->on('users')->nullOnDelete();

            $table->index(['institution_id', 'student_profile_id'], 'sd_student_index');
            $table->index(['institution_id', 'document_type'], 'sd_type_index');
            $table->index(['institution_id', 'verification_status'], 'sd_status_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_documents');
    }
};
