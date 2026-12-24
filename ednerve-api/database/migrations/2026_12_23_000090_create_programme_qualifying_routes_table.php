<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('programme_qualifying_routes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('programme_id');
            $table->string('route_code', 60);
            $table->string('route_name', 180);
            $table->string('qualification_level', 40);
            $table->string('entry_type', 30)->default('regular'); // regular | lateral_entry
            $table->string('stream_or_discipline', 180)->nullable();
            $table->decimal('minimum_percentage', 5, 2)->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->foreign('institution_id', 'pqr_inst_fk')->references('id')->on('institutions')->restrictOnDelete();
            $table->foreign(['institution_id', 'programme_id'], 'pqr_programme_fk')
                ->references(['institution_id', 'id'])->on('programmes')->cascadeOnDelete();
            $table->unique(['institution_id', 'programme_id', 'route_code'], 'pqr_route_code_unique');
            $table->unique(['institution_id', 'id'], 'pqr_inst_id_unique');
            $table->index(['institution_id', 'programme_id', 'is_active'], 'pqr_programme_active_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('programme_qualifying_routes');
    }
};
