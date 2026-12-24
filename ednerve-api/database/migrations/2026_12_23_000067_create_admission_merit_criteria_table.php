<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('admission_merit_criteria', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->unsignedBigInteger('intake_id');
            $table->string('scoring_method', 30)->default('qualifying_only');
            // qualifying_only | entrance_only | weighted
            $table->decimal('academic_weightage', 5, 2)->default(100);
            $table->decimal('entrance_weightage', 5, 2)->default(0);
            $table->string('academic_qualification_level', 40)->nullable();
            $table->string('qualifying_exam_name', 150)->nullable();
            $table->string('entrance_exam_name', 150)->nullable();
            // JSON policy supports any discipline without fixed subject columns.
            $table->json('scoring_config')->nullable();
            $table->json('qualifying_subject_rules')->nullable();
            // Ordered array of subject/score rules, e.g. Mathematics, Physics, English.
            $table->json('tie_breakers')->nullable();
            $table->unsignedSmallInteger('policy_version')->default(1);
            $table->boolean('is_active')->default(true);
            $table->text('policy_notes')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['institution_id', 'intake_id']);
            $table->foreign(['institution_id', 'intake_id'])->references(['institution_id', 'id'])->on('admission_intakes')->cascadeOnDelete();
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('admission_merit_criteria');
    }
};
