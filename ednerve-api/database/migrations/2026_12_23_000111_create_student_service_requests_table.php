<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_service_requests', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('student_profile_id');
            $table->string('request_number', 32)->unique();
            $table->string('request_type', 40);
            $table->string('subject', 180);
            $table->text('description');
            $table->string('status', 24)->default('submitted');
            $table->text('staff_response')->nullable();
            $table->unsignedBigInteger('handled_by')->nullable();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();

            $table->foreign('institution_id')->references('id')->on('institutions')->restrictOnDelete();
            $table->foreign(['institution_id', 'student_profile_id'], 'ssr_institution_student_foreign')
                ->references(['institution_id', 'id'])->on('student_profiles')->cascadeOnDelete();
            $table->foreign('handled_by')->references('id')->on('users')->nullOnDelete();
            $table->index(['institution_id', 'student_profile_id', 'created_at'], 'ssr_student_created_index');
            $table->index(['institution_id', 'status'], 'ssr_status_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_service_requests');
    }
};
