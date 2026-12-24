<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('student_identifier_sequences', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->string('identifier_type', 30)->default('prn');
            $table->string('scope_key', 500);
            $table->unsignedBigInteger('last_value')->default(0);
            $table->timestamps();
            $table->unique(['institution_id', 'identifier_type', 'scope_key'], 'student_identifier_sequence_scope_unique');
            $table->foreign('institution_id')->references('id')->on('institutions')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_identifier_sequences');
    }
};
