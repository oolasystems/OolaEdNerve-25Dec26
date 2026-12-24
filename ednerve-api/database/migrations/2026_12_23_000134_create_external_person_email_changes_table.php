<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_person_email_changes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('external_person_id')->constrained('external_person_profiles')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('old_email', 190);
            $table->string('new_email', 190);
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('token_hash', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('superseded_at')->nullable();
            $table->timestamp('expired_at')->nullable();
            $table->timestamps();
            $table->index(['institution_id', 'external_person_id', 'created_at'], 'external_email_change_history_idx');
            $table->index(['user_id', 'verified_at', 'expires_at'], 'external_email_change_pending_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_person_email_changes');
    }
};
