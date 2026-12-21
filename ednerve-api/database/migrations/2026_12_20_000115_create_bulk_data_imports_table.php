<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bulk_data_imports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('resource_key', 64);
            $table->string('original_filename', 255);
            $table->string('status', 24)->default('previewed');
            $table->unsignedInteger('total_rows')->default(0);
            $table->unsignedInteger('valid_rows')->default(0);
            $table->unsignedInteger('invalid_rows')->default(0);
            $table->unsignedInteger('imported_rows')->default(0);
            $table->unsignedInteger('failed_rows')->default(0);
            $table->json('preview_data')->nullable();
            $table->json('row_errors')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'resource_key', 'created_at'], 'bulk_import_institution_resource_idx');
            $table->index(['institution_id', 'status'], 'bulk_import_institution_status_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_data_imports');
    }
};
