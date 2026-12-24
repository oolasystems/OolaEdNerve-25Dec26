<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('admission_intake_policies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->unsignedBigInteger('intake_id');
            $table->json('reservation_rules')->nullable();
            $table->json('merit_tie_breakers')->nullable();
            $table->json('fee_policy')->nullable();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->unique(['institution_id', 'intake_id']);
            $table->foreign(['institution_id', 'intake_id'])->references(['institution_id', 'id'])->on('admission_intakes')->cascadeOnDelete();
        });
    }
    public function down(): void { Schema::dropIfExists('admission_intake_policies'); }
};
