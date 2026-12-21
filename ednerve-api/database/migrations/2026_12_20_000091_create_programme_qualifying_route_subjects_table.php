<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('programme_qualifying_route_subjects', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('route_id');
            $table->unsignedBigInteger('subject_id');
            $table->string('requirement_type', 20)->default('required'); // required | optional
            $table->decimal('minimum_percentage', 5, 2)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->foreign('institution_id', 'pqrs_inst_fk')->references('id')->on('institutions')->restrictOnDelete();
            $table->foreign(['institution_id', 'route_id'], 'pqrs_route_fk')
                ->references(['institution_id', 'id'])->on('programme_qualifying_routes')->cascadeOnDelete();
            $table->foreign(['institution_id', 'subject_id'], 'pqrs_subject_fk')
                ->references(['institution_id', 'id'])->on('subjects')->restrictOnDelete();
            $table->unique(['institution_id', 'route_id', 'subject_id'], 'pqrs_route_subject_unique');
            $table->index(['institution_id', 'route_id', 'requirement_type'], 'pqrs_route_requirement_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('programme_qualifying_route_subjects');
    }
};
