<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalPersonInvitation;
use App\Models\ExternalPersonEmailChange;
use App\Services\AuditService;
use App\Models\ExternalPersonProfile;
use App\Models\Role;
use App\Models\User;
use App\Models\UserRoleAssignment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ExternalPersonPortalController extends Controller
{
    private const ROLES = ['external_examiner', 'visiting_faculty'];

    public function verifyEmailChange(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|size:64']);
        $change = ExternalPersonEmailChange::where('token_hash', hash('sha256', $data['token']))->first();
        abort_unless($change, 422, 'This verification link is invalid or has already been used.');

        if ($change->verified_at || $change->superseded_at || $change->expired_at) {
            app(AuditService::class)->record($request, 'external_person.email_change.replay_or_superseded', 'external_people', $change, null, ['status' => $change->verified_at ? 'already_verified' : ($change->superseded_at ? 'superseded' : 'expired')], 'A used or superseded email verification link was presented.', (int) $change->institution_id);
            abort(422, 'This verification link is no longer valid.');
        }
        if ($change->expires_at->isPast()) {
            $change->update(['expired_at' => now()]);
            app(AuditService::class)->record($request, 'external_person.email_change.expired', 'external_people', $change, ['email' => $change->old_email], ['email' => $change->new_email], 'Email verification link expired.', (int) $change->institution_id);
            abort(422, 'This verification link has expired. Ask your institution administrator to resend it.');
        }

        DB::transaction(function () use ($change) {
            $locked = ExternalPersonEmailChange::whereKey($change->id)->lockForUpdate()->firstOrFail();
            abort_unless(!$locked->verified_at && !$locked->superseded_at && !$locked->expired_at && $locked->expires_at->isFuture(), 422, 'This verification link is no longer valid.');
            $user = User::whereKey($locked->user_id)->lockForUpdate()->firstOrFail();
            abort_unless(strcasecmp($user->email, $locked->new_email) === 0, 422, 'The account email has changed since this link was issued.');
            $user->forceFill(['email_verified_at' => now()])->save();
            $locked->update(['verified_at' => now()]);
        });

        app(AuditService::class)->record($request, 'external_person.email_change.verified', 'external_people', $change, ['email' => $change->old_email], ['email' => $change->new_email], 'New sign-in email verified.', (int) $change->institution_id);
        return response()->json(['message' => 'Email address verified successfully. You can continue using your existing account session.']);
    }

    public function invite(Request $request)
    {
        abort_unless($request->user()->isInstitutionAdmin() || $request->user()->hasPermission('external_people.manage'), 403);
        $iid = (int) $request->user()->institution_id;
        $data = $request->validate([
            'name' => 'required|string|max:180', 'email' => 'required|email|max:190',
            'role_code' => ['required', Rule::in(self::ROLES)], 'phone' => 'nullable|string|max:40',
            'designation' => 'nullable|string|max:160', 'organisation' => 'nullable|string|max:180',
        ]);
        $existing = User::where('email', $data['email'])->first();
        abort_if($existing && (!$existing->isInstitutionUser() || (int) $existing->institution_id !== $iid), 422, 'This email is already registered outside this institution.');

        $person = ExternalPersonProfile::updateOrCreate(
            ['institution_id' => $iid, 'contact_email' => strtolower(trim($data['email']))],
            ['person_type' => $data['role_code'], 'name' => $data['name'], 'phone' => $data['phone'] ?? null, 'designation' => $data['designation'] ?? null, 'organisation' => $data['organisation'] ?? null, 'is_active' => true]
        );
        abort_if($person->user_id && $person->user, 422, 'This external person already has an active portal account.');

        $rawToken = Str::random(64);
        $invitation = ExternalPersonInvitation::create([
            'institution_id' => $iid, 'external_person_id' => $person->id, 'role_code' => $data['role_code'],
            'token_hash' => hash('sha256', $rawToken), 'invited_by' => $request->user()->id, 'expires_at' => now()->addDays(7),
        ]);
        $url = rtrim(config('services.frontend_url') ?: config('app.url'), '/') . '/external/activate?token=' . urlencode($rawToken);
        try {
            Mail::raw("You have been invited to OolaEdNerve. Activate your institution portal account using this secure link (valid for 7 days):\n\n{$url}\n\nIf you were not expecting this invitation, you may ignore this email.", function ($message) use ($person) {
                $message->to($person->contact_email)->subject('OolaEdNerve portal invitation');
            });
        } catch (\Throwable $e) {
            report($e);
            $invitation->delete();
            abort(503, 'Invitation could not be delivered. Check institution email configuration and retry.');
        }
        return response()->json(['message' => 'Invitation sent.', 'person' => $person->load('user'), 'expires_at' => $invitation->expires_at], 201);
    }

    public function acceptInvitation(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|size:64', 'password' => 'required|string|min:12|confirmed']);
        $invitation = ExternalPersonInvitation::with('person')->where('token_hash', hash('sha256', $data['token']))->first();
        abort_unless($invitation && !$invitation->accepted_at && !$invitation->revoked_at && $invitation->expires_at->isFuture() && $invitation->person?->is_active, 422, 'This invitation is invalid, expired, or already used.');

        $user = DB::transaction(function () use ($invitation, $data) {
            $person = ExternalPersonProfile::whereKey($invitation->external_person_id)->lockForUpdate()->firstOrFail();
            $user = User::where('email', $person->contact_email)->lockForUpdate()->first();
            abort_if($user && (!$user->isInstitutionUser() || (int) $user->institution_id !== (int) $invitation->institution_id), 422, 'The email is already associated with another account.');
            if (!$user) {
                $user = User::create(['account_type' => 'institution', 'institution_id' => $invitation->institution_id, 'name' => $person->name, 'email' => $person->contact_email, 'phone' => $person->phone, 'password' => Hash::make($data['password']), 'status' => 'active', 'email_verified_at' => now()]);
            } else {
                $user->update(['password' => Hash::make($data['password']), 'status' => 'active', 'email_verified_at' => $user->email_verified_at ?? now()]);
            }
            $role = Role::where('code', $invitation->role_code)->where('status', 'active')->firstOrFail();
            UserRoleAssignment::firstOrCreate(
                ['institution_id' => $invitation->institution_id, 'user_id' => $user->id, 'role_id' => $role->id],
                ['status' => 'active', 'is_primary' => !$user->roleAssignments()->where('status', 'active')->exists(), 'starts_at' => now()]
            );
            $person->update(['user_id' => $user->id]);
            $invitation->update(['accepted_at' => now()]);
            return $user;
        });
        return response()->json(['message' => 'Account activated. Sign in using your email and password.', 'email' => $user->email]);
    }

    /**
     * Save the authenticated external person's own portal profile.
     * Email changes update the canonical users.email and require fresh verification.
     */
    public function updateProfile(Request $request)
    {
        $user = $request->user();
        abort_unless($user && ($user->hasRole('external_examiner') || $user->hasRole('visiting_faculty')), 403);

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:180',
            'email' => 'sometimes|required|email|max:190',
            'phone' => 'sometimes|nullable|string|max:40',
            'designation' => 'sometimes|nullable|string|max:160',
            'organisation' => 'sometimes|nullable|string|max:180',
            'department' => 'sometimes|nullable|string|max:160',
            'qualification' => 'sometimes|nullable|string|max:255',
            'expertise' => 'sometimes|nullable|string|max:5000',
            'city' => 'sometimes|nullable|string|max:100',
            'state' => 'sometimes|nullable|string|max:100',
            'country' => 'sometimes|nullable|string|max:100',
        ]);

        $institutionId = (int) $user->institution_id;
        $person = ExternalPersonProfile::query()
            ->where('institution_id', $institutionId)
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->with('user')
            ->firstOrFail();

        $oldEmail = (string) $user->email;
        $newEmail = isset($data['email']) ? strtolower(trim($data['email'])) : null;
        $emailChange = null;
        $supersededChanges = collect();
        $plainToken = null;

        DB::transaction(function () use ($person, $user, $data, $institutionId, $oldEmail, $newEmail, &$emailChange, &$supersededChanges, &$plainToken) {
            $lockedPerson = ExternalPersonProfile::query()
                ->where('institution_id', $institutionId)
                ->whereKey($person->id)
                ->lockForUpdate()
                ->firstOrFail();
            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();

            if ($newEmail !== null && strcasecmp($oldEmail, $newEmail) !== 0) {
                abort_if(User::where('email', $newEmail)->where('id', '!=', $lockedUser->id)->exists(), 422, 'This email is already registered to another account.');
                abort_if(ExternalPersonProfile::where('institution_id', $institutionId)
                    ->where('contact_email', $newEmail)->where('id', '!=', $lockedPerson->id)->exists(), 422, 'This email is already used by another external person in this institution.');

                $supersededChanges = ExternalPersonEmailChange::where('external_person_id', $lockedPerson->id)
                    ->whereNull('verified_at')->whereNull('superseded_at')->whereNull('expired_at')->get();
                foreach ($supersededChanges as $change) {
                    $change->update(['superseded_at' => now()]);
                }

                $lockedUser->forceFill(['email' => $newEmail, 'email_verified_at' => null])->save();
                $lockedPerson->contact_email = $newEmail;
                $plainToken = Str::random(64);
                $emailChange = ExternalPersonEmailChange::create([
                    'institution_id' => $institutionId,
                    'external_person_id' => $lockedPerson->id,
                    'user_id' => $lockedUser->id,
                    'old_email' => $oldEmail,
                    'new_email' => $newEmail,
                    'requested_by' => $lockedUser->id,
                    'token_hash' => hash('sha256', $plainToken),
                    'expires_at' => now()->addMinutes(60),
                ]);
            }

            $profileFields = ['name', 'phone', 'designation', 'organisation', 'department', 'qualification', 'expertise', 'city', 'state', 'country'];
            $lockedPerson->fill(array_intersect_key($data, array_flip($profileFields)))->save();
            if (array_key_exists('name', $data)) {
                $lockedUser->forceFill(['name' => $data['name']])->save();
            }
        });

        foreach ($supersededChanges as $change) {
            app(AuditService::class)->record($request, 'external_person.email_change.superseded', 'external_people', $change,
                ['email' => $change->old_email], ['email' => $change->new_email], 'Pending email verification superseded by a newer request.', $institutionId);
        }

        if ($emailChange) {
            $url = rtrim(config('services.frontend_url') ?: config('app.url'), '/') . '/external/verify-email?token=' . urlencode($plainToken);
            try {
                Mail::raw("A change to your OolaEdNerve sign-in email was requested. Verify the new address within 60 minutes:\n\n{$url}\n\nIf you did not request this change, contact your institution administrator.",
                    fn ($message) => $message->to($newEmail)->subject('Verify your new OolaEdNerve email address'));
            } catch (\Throwable $e) {
                report($e);
                app(AuditService::class)->record($request, 'external_person.email_change.delivery_failed', 'external_people', $person,
                    ['email' => $oldEmail], ['email' => $newEmail], 'Email verification delivery failed.', $institutionId);
                return response()->json(['message' => 'Profile saved, but verification email could not be delivered. Contact your institution administrator.'], 503);
            }
            app(AuditService::class)->record($request, 'external_person.email_change.requested', 'external_people', $person,
                ['email' => $oldEmail], ['email' => $newEmail, 'verification_expires_at' => $emailChange->expires_at?->toISOString()],
                'External person requested a sign-in email change; verification sent.', $institutionId);
        }

        app(AuditService::class)->record($request, 'external_person.self_profile.updated', 'external_people', $person,
            null, ['changed_fields' => array_values(array_unique(array_merge(array_keys($data), $newEmail !== null && strcasecmp($oldEmail, $newEmail) !== 0 ? ['email'] : [])))],
            'External person updated their own portal profile.', $institutionId);

        return response()->json([
            'message' => $emailChange ? 'Profile saved. Verify your new email address using the link sent to it.' : 'Profile saved successfully.',
            'profile' => $person->fresh()->load('user'),
            'email_verification_pending' => (bool) $emailChange,
        ]);
    }

    /**
     * Verify an external person's institutional profile.
     *
     * This is an institutional profile approval; it does not change the
     * person's login credentials or bypass email-change verification.
     */
    public function verifyProfile(Request $request, int $id)
    {
        $data = $request->validate([
            'verification_note' => 'nullable|string|max:2000',
        ]);

        $institutionId = (int) $request->user()->institution_id;

        $profile = DB::transaction(function () use ($id, $institutionId, $request, $data) {
            $profile = ExternalPersonProfile::query()
                ->where('institution_id', $institutionId)
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless($profile->is_active, 422, 'An inactive external-person profile cannot be verified.');

            $wasVerified = $profile->verified_at !== null;
            $oldValues = [
                'verified_at' => $profile->verified_at?->toISOString(),
                'verified_by' => $profile->verified_by,
                'verification_note' => $profile->verification_note,
            ];

            $profile->forceFill([
                'verified_at' => now(),
                'verified_by' => $request->user()->id,
                'verification_note' => $data['verification_note'] ?? $profile->verification_note,
            ])->save();

            app(AuditService::class)->record(
                $request,
                $wasVerified ? 'external_person.profile.reverified' : 'external_person.profile.verified',
                'external_people',
                $profile,
                $oldValues,
                [
                    'verified_at' => $profile->verified_at?->toISOString(),
                    'verified_by' => $profile->verified_by,
                    'verification_note' => $profile->verification_note,
                ],
                $wasVerified ? 'External-person profile verification updated.' : 'External-person profile verified.',
                $institutionId
            );

            return $profile->fresh()->load('user');
        });

        return response()->json([
            'message' => 'External-person profile verified successfully.',
            'person' => $profile,
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        abort_unless($user->hasRole('external_examiner') || $user->hasRole('visiting_faculty'), 403);
        $profile = ExternalPersonProfile::where('institution_id', $user->institution_id)->where('user_id', $user->id)->firstOrFail();
        return response()->json(['profile' => $profile, 'roles' => array_values(array_filter(['external_examiner', 'visiting_faculty'], fn ($role) => $user->hasRole($role)))]);
    }
}
