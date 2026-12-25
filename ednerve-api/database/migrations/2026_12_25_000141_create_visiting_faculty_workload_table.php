<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_workload', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('appointment_id')->constrained('visiting_faculty_appointments')->cascadeOnDelete();
            $table->foreignId('subject_allocation_id')->nullable()->constrained('visiting_faculty_subject_allocations')->nullOnDelete();
            $table->string('week_start_date', 10)->nullable();
            $table->string('month', 7)->nullable(); // YYYY-MM
            $table->integer('lecture_hours')->default(0);
            $table->integer('tutorial_hours')->default(0);
            $table->integer('practical_hours')->default(0);
            $table->integer('total_hours')->default(0);
            $table->decimal('calculated_honorarium', 10, 2)->default(0);
            $table->string('status', 40)->default('pending'); // pending, verified, approved, paid
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'appointment_id']);
            $table->index(['appointment_id', 'month']);
            $table->index(['status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_workload');
    }
};
