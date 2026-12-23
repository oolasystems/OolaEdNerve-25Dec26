<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('external_person_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('person_type', 30)->default('external');
            $table->string('name', 180);
            $table->string('email', 190);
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
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['institution_id', 'email'], 'external_person_institution_email_unique');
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

        Schema::table('external_examiners', function (Blueprint $table) {
            $table->foreignId('external_person_id')->nullable()->after('institution_id')
                ->constrained('external_person_profiles')->nullOnDelete();
            $table->unique('external_person_id', 'external_examiner_person_unique');
        });

        DB::table('external_examiners')->orderBy('id')->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                $personId = DB::table('external_person_profiles')->insertGetId([
                    'institution_id' => $row->institution_id, 'person_type' => 'external',
                    'name' => $row->name, 'email' => strtolower($row->email), 'phone' => $row->phone,
                    'designation' => $row->designation, 'organisation' => $row->organisation,
                    'department' => $row->department, 'expertise' => $row->expertise,
                    'qualification' => $row->qualification, 'city' => $row->city, 'state' => $row->state,
                    'country' => $row->country ?? 'India', 'is_active' => $row->is_active,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
                DB::table('external_examiners')->where('id', $row->id)->update(['external_person_id' => $personId]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('external_examiners', function (Blueprint $table) {
            $table->dropUnique('external_examiner_person_unique');
            $table->dropConstrainedForeignId('external_person_id');
        });
        Schema::dropIfExists('external_person_invitations');
        Schema::dropIfExists('external_person_profiles');
    }
};
