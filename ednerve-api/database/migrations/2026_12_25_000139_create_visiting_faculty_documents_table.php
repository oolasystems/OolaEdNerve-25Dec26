<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained('visiting_faculty_appointments')->nullOnDelete();
            $table->string('document_type', 60)->comment('appointment_order, id_proof, qualification_cert, experience_cert, bank_details, tax_doc, other');
            $table->string('original_name', 255);
            $table->string('storage_path', 500);
            $table->string('mime_type', 100)->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();
            $table->string('checksum_sha256', 64)->nullable();
            $table->string('status', 40)->default('uploaded'); // uploaded, verified, rejected
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('verification_note')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'external_person_id'], 'idx_visfacdoc_insid_extperid');
            $table->index(['external_person_id', 'document_type'], 'idx_visfacdoc_extperid_doctyp');
            $table->index(['appointment_id']);
            $table->index(['status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_documents');
    }
};
