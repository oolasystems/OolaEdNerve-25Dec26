<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('exam_fee_configurations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->foreignId('fee_head_id')->constrained('fee_heads')->restrictOnDelete();
            $table->foreignId('programme_id')->nullable()->constrained('programmes')->restrictOnDelete();
            $table->foreignId('academic_session_id')->nullable()->constrained('academic_sessions')->restrictOnDelete();
            $table->foreignId('exam_kind_id')->nullable()->constrained('exam_kinds')->restrictOnDelete();
            $table->string('attempt_type', 20)->default('regular'); // regular|backlog|supplementary|revaluation
            $table->decimal('amount', 10, 2);
            $table->string('status', 20)->default('active');
            $table->date('effective_from')->nullable();
            $table->date('effective_until')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'programme_id', 'academic_session_id', 'status'], 'exam_fee_scope_idx');
        });

        Schema::create('fee_concession_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->restrictOnDelete();
            $table->string('code', 30);
            $table->string('name', 150);
            $table->string('calculation_type', 20); // percentage|fixed
            $table->decimal('value', 10, 2);
            $table->decimal('maximum_amount', 10, 2)->nullable();
            $table->foreignId('fee_head_id')->nullable()->constrained('fee_heads')->restrictOnDelete();
            $table->foreignId('programme_id')->nullable()->constrained('programmes')->restrictOnDelete();
            $table->string('status', 20)->default('active');
            $table->text('eligibility_notes')->nullable();
            $table->timestamps();
            $table->unique(['institution_id', 'code'], 'fee_concession_rule_code_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fee_concession_rules');
        Schema::dropIfExists('exam_fee_configurations');
    }
};
