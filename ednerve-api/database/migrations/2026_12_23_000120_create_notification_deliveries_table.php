<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->uuid('notification_id')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('channel', 30); // in_app, email
            $table->string('status', 30)->default('pending'); // pending, sent, failed, skipped
            $table->string('dedupe_key', 191)->nullable();
            $table->string('template_key', 120)->nullable();
            $table->string('category', 60)->nullable();
            $table->string('to_email', 191)->nullable();
            $table->string('subject', 255)->nullable();
            $table->text('body')->nullable();
            $table->json('context')->nullable();
            $table->string('provider', 60)->nullable();
            $table->text('error_message')->nullable();
            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedSmallInteger('max_attempts')->default(3);
            $table->timestamp('last_attempted_at')->nullable();
            $table->timestamp('next_retry_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->index(['institution_id', 'status']);
            $table->index(['institution_id', 'created_at']);
            $table->index('dedupe_key');
            $table->foreign('notification_id')->references('id')->on('notifications')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_deliveries');
    }
};
