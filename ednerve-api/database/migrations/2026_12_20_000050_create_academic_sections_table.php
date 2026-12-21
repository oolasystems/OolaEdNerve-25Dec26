
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * First-class academic section/batch entity.
 *
 * Supports manually created and automatically generated
 * sections and batches.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('academic_sections', function (Blueprint $table) {
            $table->engine = 'InnoDB';

            $table->id();

            $table->unsignedBigInteger('institution_id');

            $table->unsignedBigInteger('academic_session_id')->nullable();
            $table->unsignedBigInteger('programme_id')->nullable();
            $table->unsignedTinyInteger('semester')->nullable();

            $table->string('kind', 20)->default('section');
            $table->boolean('is_auto_generated')->default(false);

            $table->string('code', 30);
            $table->string('name', 150);
            $table->unsignedInteger('capacity')->nullable();
            $table->string('status', 20)->default('active');

            $table->timestamps();

            // Primary institution relationship
            $table->foreign('institution_id', 'asec_institution_foreign')
                ->references('id')
                ->on('institutions')
                ->restrictOnDelete();

            // Institution-scoped academic session relationship
            $table->foreign(
                ['institution_id', 'academic_session_id'],
                'asec_institution_session_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('academic_sessions')
                ->restrictOnDelete();

            // Institution-scoped programme relationship
            $table->foreign(
                ['institution_id', 'programme_id'],
                'asec_institution_programme_foreign'
            )
                ->references(['institution_id', 'id'])
                ->on('programmes')
                ->restrictOnDelete();

            // Required composite candidate key for tenant-safe references
            $table->unique(
                ['institution_id', 'id'],
                'asec_institution_id_unique'
            );

            // Prevent duplicate section/batch codes within the same scope
            $table->unique(
                [
                    'institution_id',
                    'academic_session_id',
                    'programme_id',
                    'semester',
                    'code',
                ],
                'asec_scope_code_unique'
            );

            // Supporting indexes
            $table->index(
                ['institution_id', 'programme_id', 'semester'],
                'asec_prog_sem_index'
            );

            $table->index(
                ['institution_id', 'status'],
                'asec_status_index'
            );

            $table->index(
                ['institution_id', 'kind'],
                'asec_kind_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_sections');
    }
};
