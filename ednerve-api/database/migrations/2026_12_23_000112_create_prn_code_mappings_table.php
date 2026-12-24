<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('prn_code_mappings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('mapping_type', 30); // level | school | programme
            $table->string('source_code', 80);
            $table->string('prn_code', 40);
            $table->string('label', 160)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['institution_id', 'mapping_type', 'source_code'], 'prn_mapping_source_unique');
            $table->unique(['institution_id', 'mapping_type', 'prn_code'], 'prn_mapping_code_unique');
        });
    }
    public function down(): void { Schema::dropIfExists('prn_code_mappings'); }
};
