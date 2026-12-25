<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_attendance', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('appointment_id')->constrained('visiting_faculty_appointments')->cascadeOnDelete();
            $table->foreignId('subject_allocation_id')->nullable()->constrained('visiting_faculty_subject_allocations')->nullOnDelete();
            $table->date('attendance_date');
            $table->string('lecture_type', 40)->default('regular'); // regular, tutorial, practical, exam_duty, other
            $table->integer('hours_conducted')->default(0);
            $table->integer('hours_scheduled')->default(0);
            $table->integer('student_count')->default(0);
            $table->string('status', 40)->default('present'); // present, absent, cancelled, on_leave
            $table->string('leave_type', 40)->nullable(); // casual, sick, other
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'appointment_id']);
            $table->index(['appointment_id', 'attendance_date']);
            $table->index(['attendance_date']);
            $table->index(['status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_attendance');
    }
};
