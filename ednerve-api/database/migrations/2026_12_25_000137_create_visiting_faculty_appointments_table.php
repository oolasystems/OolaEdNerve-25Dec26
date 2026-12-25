<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->foreignId('visiting_faculty_category_id')->constrained('visiting_faculty_categories', 'id', 'vfa_appointments_category_fk')->cascadeOnDelete();
            $table->foreignId('academic_unit_id')->nullable()->constrained('academic_units')->nullOnDelete();
            $table->foreignId('nominated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('appointment_type', 40)->default('regular')->comment('regular, temporary, guest, adjunct');
            $table->string('department', 100);
            $table->string('designation', 100);
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->date('contract_validity_from');
            $table->date('contract_validity_to');
            $table->integer('approved_hours_per_week')->default(0);
            $table->decimal('monthly_honorarium', 10, 2)->default(0);
            $table->string('status', 40)->default('pending'); // pending, approved, active, expired, terminated
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'external_person_id'], 'idx_visfacapp_insid_extperid');
            $table->index(['institution_id', 'status']);
            $table->index(['institution_id', 'contract_validity_from', 'contract_validity_to'], 'idx_visfacapp_insid_convalfro_convalto');
            $table->index(['academic_unit_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_appointments');
    }
};
