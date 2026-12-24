<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admission_application_qualification_subjects', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('institution_id');
            $table->unsignedBigInteger('qualification_id');
            $table->unsignedBigInteger('subject_master_id')->nullable();
            $table->string('subject_code', 40)->nullable();
            $table->string('subject_name', 120);
            $table->string('subject_group', 60)->nullable(); // PCM, PCB, language, commerce, etc.
            $table->decimal('maximum_marks', 10, 2)->nullable();
            $table->decimal('marks_obtained', 10, 2)->nullable();
            $table->decimal('percentage', 6, 2)->nullable();
            $table->string('grade', 20)->nullable();
            $table->boolean('is_core')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            // Explicit short names avoid MySQL's 64-character identifier limit.
            $table->foreign('institution_id', 'adm_qual_sub_inst_fk')
                ->references('id')
                ->on('institutions')
                ->restrictOnDelete();

            $table->foreign(['institution_id', 'qualification_id'], 'adm_qual_sub_parent_fk')
                ->references(['institution_id', 'id'])
                ->on('admission_application_qualifications')
                ->cascadeOnDelete();

            $table->foreign(['institution_id', 'subject_master_id'], 'aaq_subject_master_fk')
                ->references(['institution_id', 'id'])
                ->on('subjects')
                ->restrictOnDelete();

            $table->unique(
                ['institution_id', 'qualification_id', 'subject_name'],
                'adm_qual_sub_unique'
            );
            $table->index(
                ['institution_id', 'qualification_id', 'subject_group', 'sort_order'],
                'adm_qual_sub_group_idx'
            );
            $table->index(['institution_id', 'subject_master_id'], 'aaq_subject_master_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admission_application_qualification_subjects');
    }
};
