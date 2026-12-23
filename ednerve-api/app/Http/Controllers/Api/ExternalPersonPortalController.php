<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalPersonInvitation;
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
            ['institution_id' => $iid, 'email' => strtolower($data['email'])],
            ['name' => $data['name'], 'phone' => $data['phone'] ?? null, 'designation' => $data['designation'] ?? null, 'organisation' => $data['organisation'] ?? null, 'is_active' => true]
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
                $message->to($person->email)->subject('OolaEdNerve portal invitation');
            });
        } catch (\Throwable $e) {
            report($e);
            $invitation->delete();
            abort(503, 'Invitation could not be delivered. Check institution email configuration and retry.');
        }
        return response()->json(['message' => 'Invitation sent.', 'person' => $person, 'expires_at' => $invitation->expires_at], 201);
    }

    public function acceptInvitation(Request $request)
    {
        $data = $request->validate(['token' => 'required|string|size:64', 'password' => 'required|string|min:12|confirmed']);
        $invitation = ExternalPersonInvitation::with('person')->where('token_hash', hash('sha256', $data['token']))->first();
        abort_unless($invitation && !$invitation->accepted_at && !$invitation->revoked_at && $invitation->expires_at->isFuture() && $invitation->person?->is_active, 422, 'This invitation is invalid, expired, or already used.');

        $user = DB::transaction(function () use ($invitation, $data) {
            $person = ExternalPersonProfile::whereKey($invitation->external_person_id)->lockForUpdate()->firstOrFail();
            $user = User::where('email', $person->email)->lockForUpdate()->first();
            abort_if($user && (!$user->isInstitutionUser() || (int) $user->institution_id !== (int) $invitation->institution_id), 422, 'The email is already associated with another account.');
            if (!$user) {
                $user = User::create(['account_type' => 'institution', 'institution_id' => $invitation->institution_id, 'name' => $person->name, 'email' => $person->email, 'phone' => $person->phone, 'password' => Hash::make($data['password']), 'status' => 'active', 'email_verified_at' => now()]);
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

    public function me(Request $request)
    {
        $user = $request->user();
        abort_unless($user->hasRole('external_examiner') || $user->hasRole('visiting_faculty'), 403);
        $profile = ExternalPersonProfile::where('institution_id', $user->institution_id)->where('user_id', $user->id)->firstOrFail();
        return response()->json(['profile' => $profile, 'roles' => array_values(array_filter(['external_examiner', 'visiting_faculty'], fn ($role) => $user->hasRole($role)))]);
    }
}
