<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_subject_allocations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('appointment_id')->constrained('visiting_faculty_appointments')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('academic_session_id')->nullable()->constrained('academic_sessions')->nullOnDelete();
            $table->foreignId('academic_section_id')->nullable()->constrained('academic_sections')->nullOnDelete();
            $table->integer('lecture_hours_per_week')->default(0);
            $table->integer('tutorial_hours_per_week')->default(0);
            $table->integer('practical_hours_per_week')->default(0);
            $table->decimal('honorarium_per_hour', 10, 2)->default(0);
            $table->string('allocation_type', 40)->default('regular'); // regular, additional, substitute
            $table->string('status', 40)->default('active'); // active, inactive, completed
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'appointment_id'], 'idx_visfacsuball_insid_appid');
            $table->index(['subject_id']);
            $table->index(['academic_session_id', 'academic_section_id'], 'idx_visfacsuball_acasesid_acasecid');
            $table->index(['status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_subject_allocations');
    }
};
