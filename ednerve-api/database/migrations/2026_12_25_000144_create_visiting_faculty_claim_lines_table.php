<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visiting_faculty_claim_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('claim_id')->constrained('visiting_faculty_claims')->cascadeOnDelete();
            $table->string('line_type', 40); // lecture, tutorial, practical, ta, da, other_expense
            $table->string('description', 255);
            $table->integer('quantity')->default(1); // hours or units
            $table->decimal('rate', 10, 2)->default(0);
            $table->decimal('amount', 10, 2)->default(0);
            $table->date('effective_date')->nullable();
            $table->foreignId('subject_allocation_id')->nullable()->constrained('visiting_faculty_subject_allocations')->nullOnDelete();
            $table->foreignId('workload_id')->nullable()->constrained('visiting_faculty_workload')->nullOnDelete();
            $table->timestamps();

            $table->index(['institution_id', 'claim_id']);
            $table->index(['claim_id']);
            $table->index(['line_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visiting_faculty_claim_lines');
    }
};
