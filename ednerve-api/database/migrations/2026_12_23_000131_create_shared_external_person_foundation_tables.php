<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_person_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('person_type', 30)->default('external');
            $table->string('name', 180);
            $table->string('contact_email', 190);
            $table->string('phone', 40)->nullable();
            $table->string('designation', 160)->nullable();
            $table->string('organisation', 180)->nullable();
            $table->string('department', 160)->nullable();
            $table->text('expertise')->nullable();
            $table->string('qualification', 255)->nullable();
            $table->string('city', 100)->nullable();
            $table->string('state', 100)->nullable();
            $table->string('country', 100)->default('India');
            $table->text('sensitive_details')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('verification_note')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['institution_id', 'contact_email'], 'external_person_institution_contact_email_unique');
            $table->index(['institution_id', 'user_id'], 'external_person_user_idx');
        });

        Schema::create('external_person_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->string('role_code', 40);
            $table->string('token_hash', 64)->unique();
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'external_person_id', 'role_code'], 'external_invite_scope_idx');
        });


    }

    public function down(): void
    {
        Schema::dropIfExists('external_person_invitations');
        Schema::dropIfExists('external_person_profiles');
    }
};
