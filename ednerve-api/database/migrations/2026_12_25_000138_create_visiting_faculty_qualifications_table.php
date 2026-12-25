<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_qualifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->string('qualification_type', 60)->comment('degree, diploma, certificate, phd, etc.');
            $table->string('qualification_name', 100);
            $table->string('institution_name', 100);
            $table->string('field_of_study', 100)->nullable();
            $table->date('year_of_completion')->nullable();
            $table->string('grade_or_division', 40)->nullable();
            $table->text('details')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();

            $table->index(['institution_id', 'external_person_id'], 'idx_visfacqua_insid_extperid');
            $table->index(['external_person_id', 'qualification_type'], 'idx_visfacqua_extperid_quatyp');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_qualifications');
    }
};
