<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Unified metadata and version history for public assets and private documents.
 * File contents remain on the configured filesystem disks; this table stores
 * tenant/owner scope, integrity metadata and lifecycle state only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('file_metadata', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id')->nullable();
            $table->unsignedBigInteger('user_id');
            $table->string('collection', 80);
            $table->string('name');
            $table->string('disk', 40);
            $table->text('path');
            $table->string('mime_type', 150)->nullable();
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->char('checksum_sha256', 64)->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->boolean('is_current')->default(true);
            $table->json('metadata')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->index(
                ['collection', 'institution_id', 'is_current'],
                'file_meta_collection_institution_current_idx'
            );
            $table->index(
                ['collection', 'user_id', 'is_current'],
                'file_meta_collection_user_current_idx'
            );
            $table->index(
                ['institution_id', 'is_current'],
                'file_meta_institution_current_idx'
            );
            $table->index('checksum_sha256', 'file_meta_checksum_idx');

            $table->foreign('institution_id', 'file_meta_institution_fk')
                ->references('id')->on('institutions')->nullOnDelete();
            $table->foreign('user_id', 'file_meta_user_fk')
                ->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('created_by', 'file_meta_created_by_fk')
                ->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('file_metadata');
    }
};
