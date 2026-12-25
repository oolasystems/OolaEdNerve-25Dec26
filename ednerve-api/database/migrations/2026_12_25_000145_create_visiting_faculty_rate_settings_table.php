<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_rate_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('visiting_faculty_category_id')->constrained('visiting_faculty_categories', 'id', 'vfa_rates_category_fk')->cascadeOnDelete();
            $table->string('assessment_type', 60)->comment('lecture, tutorial, practical, exam_duty, paper_evaluation, other');
            $table->decimal('rate_per_hour', 10, 2)->default(0);
            $table->decimal('ta_rate', 10, 2)->default(0);
            $table->decimal('da_rate', 10, 2)->default(0);
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'visiting_faculty_category_id'], 'idx_visfacratset_insid_visfaccatid');
            $table->index(['visiting_faculty_category_id', 'assessment_type', 'is_active'], 'idx_visfacratset_visfaccatid_asstyp_isact');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_rate_settings');
    }
};
