<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Institution-scoped course category master (BSC, ESC, PCC, VSC, etc.).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subject_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->string('code', 30);
            $table->string('name', 120);
            $table->string('description', 500)->nullable();
            $table->string('status', 20)->default('active');
            $table->timestamps();

            $table->unique(['institution_id', 'code'], 'subject_categories_institution_code_unique');
            $table->unique(['institution_id', 'id'], 'subject_categories_institution_id_unique');
            $table->index(['institution_id', 'status'], 'subject_categories_institution_status_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subject_categories');
    }
};
