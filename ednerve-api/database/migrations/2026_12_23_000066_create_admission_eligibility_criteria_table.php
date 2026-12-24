<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_eligibility_criteria', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->unsignedBigInteger('intake_id');
            $table->json('criteria');
            $table->text('administrator_notes')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['institution_id', 'intake_id'], 'admission_eligibility_criteria_intake_unique');
            $table->foreign(['institution_id', 'intake_id'], 'admission_eligibility_criteria_intake_foreign')
                ->references(['institution_id', 'id'])->on('admission_intakes')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_eligibility_criteria');
    }
};
