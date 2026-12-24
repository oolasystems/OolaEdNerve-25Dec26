<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('student_leave_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->foreignId('student_profile_id')->constrained('student_profiles')->cascadeOnDelete();
            $table->string('request_number', 40);
            $table->string('leave_type', 40);
            $table->date('from_date');
            $table->date('to_date');
            $table->text('reason');
            $table->string('supporting_document_disk', 40)->nullable();
            $table->string('supporting_document_path', 500)->nullable();
            $table->string('status', 20)->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_remarks')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'request_number'], 'student_leave_request_number_unique');
            $table->index(['institution_id', 'student_profile_id', 'status'], 'student_leave_student_status_index');
            $table->index(['institution_id', 'from_date', 'to_date'], 'student_leave_dates_index');
        });
    }
    public function down(): void { Schema::dropIfExists('student_leave_applications'); }
};
