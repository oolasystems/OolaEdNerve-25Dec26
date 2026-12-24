<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_eligibility_assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->unsignedBigInteger('intake_id');
            $table->unsignedBigInteger('application_id');
            $table->string('status', 30)->default('pending_verification');
            $table->json('checks')->nullable();
            $table->text('remarks')->nullable();
            $table->foreignId('assessed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('assessed_at')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'application_id'], 'admission_eligibility_assessment_application_unique');
            $table->foreign(['institution_id', 'intake_id'], 'admission_eligibility_assessment_intake_foreign')
                ->references(['institution_id', 'id'])->on('admission_intakes')->restrictOnDelete();
            $table->foreign(['institution_id', 'application_id'], 'admission_eligibility_assessment_application_foreign')
                ->references(['institution_id', 'id'])->on('applications')->cascadeOnDelete();
            $table->index(['institution_id', 'intake_id', 'status'], 'admission_eligibility_assessment_status_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_eligibility_assessments');
    }
};
