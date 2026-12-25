<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('category_code', 40)->comment('chb, visiting_faculty, adjunct_professor, professor_of_practice, industry_expert');
            $table->string('name', 100);
            $table->string('description')->nullable();
            $table->decimal('base_honorarium_rate', 10, 2)->default(0);
            $table->decimal('ta_rate', 10, 2)->default(0);
            $table->decimal('da_rate', 10, 2)->default(0);
            $table->decimal('other_expense_rate', 10, 2)->default(0);
            $table->integer('max_hours_per_week')->default(12);
            $table->integer('max_hours_per_semester')->default(200);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['institution_id', 'category_code']);
            $table->index(['institution_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_categories');
    }
};
