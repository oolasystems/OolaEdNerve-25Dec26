<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExternalPersonEmailChange;
use App\Models\ExternalPersonProfile;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class VisitingFacultyController extends Controller
{
    private function institution(Request $request): int { return (int) $request->user()->institution_id; }

    private function authorizeView(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasPermission('external_people.view')
            || $request->user()->hasPermission('external_people.manage')
            || $request->user()->hasPermission('external_examiners.view'), 403);
    }

    private function authorizeManage(Request $request): void
    {
        abort_unless($request->user()->isInstitutionAdmin()
            || $request->user()->hasPermission('external_people.manage')
            || $request->user()->hasPermission('external_examiners.manage'), 403);
    }

    public function index(Request $request)
    {
        $this->authorizeView($request);
        $people = ExternalPersonProfile::where('institution_id', $this->institution($request))
            ->where('person_type', 'visiting_faculty')
            ->with('user:id,name,email,email_verified_at')
            ->withCount('invitations')
            ->orderBy('name')->get();

        return response()->json(['visiting_faculty' => $people]);
    }

    public function store(Request $request)
    {
        $this->authorizeManage($request);
        $iid = $this->institution($request);
        $data = $request->validate([
            'name' => 'required|string|max:180',
            'email' => 'required|email|max:190',
            'phone' => 'nullable|string|max:40',
            'designation' => 'nullable|string|max:160',
            'organisation' => 'nullable|string|max:180',
            'department' => 'nullable|string|max:160',
            'qualification' => 'nullable|string|max:255',
            'expertise' => 'nullable|string|max:5000',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
        ]);
        $email = strtolower(trim($data['email']));
        abort_if(User::where('email', $email)->exists(), 422, 'This email is already registered to an account.');
        abort_if(ExternalPersonProfile::where('institution_id', $iid)->where('contact_email', $email)->exists(), 422, 'This email is already used by an external person in this institution.');

        $person = ExternalPersonProfile::create([
            ...collect($data)->except('email')->all(),
            'institution_id' => $iid,
            'person_type' => 'visiting_faculty',
            'contact_email' => $email,
            'is_active' => $data['is_active'] ?? true,
        ]);

        app(AuditService::class)->record($request, 'visiting_faculty.created', 'external_people', $person, null, ['name' => $person->name, 'email' => $email], 'Visiting Faculty profile created.', $iid);
        return response()->json(['person' => $person->load('user'), 'message' => 'Visiting Faculty profile created.'], 201);
    }

    public function update(Request $request, int $id)
    {
        $this->authorizeManage($request);
        $iid = $this->institution($request);
        $person = ExternalPersonProfile::where('institution_id', $iid)
            ->where('person_type', 'visiting_faculty')->with('user')->findOrFail($id);

        $data = $request->validate([
            'name' => 'sometimes|required|string|max:180',
            'email' => 'sometimes|required|email|max:190',
            'phone' => 'nullable|string|max:40',
            'designation' => 'nullable|string|max:160',
            'organisation' => 'nullable|string|max:180',
            'department' => 'nullable|string|max:160',
            'qualification' => 'nullable|string|max:255',
            'expertise' => 'nullable|string|max:5000',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
        ]);

        $oldEmail = $person->user?->email ?? $person->contact_email;
        $newEmail = isset($data['email']) ? strtolower(trim($data['email'])) : null;
        $emailChange = null;
        $superseded = collect();

        DB::transaction(function () use ($person, $data, $iid, $request, $oldEmail, $newEmail, &$emailChange, &$superseded) {
            $locked = ExternalPersonProfile::where('institution_id', $iid)->whereKey($person->id)->lockForUpdate()->firstOrFail();
            $user = $locked->user_id ? User::whereKey($locked->user_id)->lockForUpdate()->first() : null;

            if ($newEmail && strcasecmp($oldEmail, $newEmail) !== 0) {
                abort_if(User::where('email', $newEmail)->when($user, fn ($q) => $q->where('id', '!=', $user->id))->exists(), 422, 'This email is already registered to another account.');
                abort_if(ExternalPersonProfile::where('institution_id', $iid)->where('contact_email', $newEmail)->where('id', '!=', $locked->id)->exists(), 422, 'This email is already used by another external person in this institution.');

                if ($user) {
                    $superseded = ExternalPersonEmailChange::where('external_person_id', $locked->id)->whereNull('verified_at')->whereNull('superseded_at')->whereNull('expired_at')->get();
                    foreach ($superseded as $change) $change->update(['superseded_at' => now()]);
                    $user->forceFill(['email' => $newEmail, 'email_verified_at' => null])->save();
                    $token = Str::random(64);
                    $emailChange = ExternalPersonEmailChange::create([
                        'institution_id' => $iid, 'external_person_id' => $locked->id, 'user_id' => $user->id,
                        'old_email' => $oldEmail, 'new_email' => $newEmail, 'requested_by' => $request->user()->id,
                        'token_hash' => hash('sha256', $token), 'expires_at' => now()->addMinutes(60),
                    ]);
                    $emailChange->setAttribute('plain_token', $token);
                }
                $locked->contact_email = $newEmail;
            }

            $locked->fill(collect($data)->except('email')->all())->save();
        });

        foreach ($superseded as $change) {
            app(AuditService::class)->record($request, 'external_person.email_change.superseded', 'external_people', $change, ['email' => $change->old_email], ['email' => $change->new_email], 'Pending verification superseded.', $iid);
        }

        if ($emailChange) {
            $url = rtrim(config('services.frontend_url') ?: config('app.url'), '/') . '/external/verify-email?token=' . urlencode($emailChange->getAttribute('plain_token'));
            try {
                Mail::raw("A change to your OolaEdNerve sign-in email was requested. Verify the new address within 60 minutes:\n\n{$url}\n\nIf you did not expect this change, contact your institution administrator.", fn ($message) => $message->to($newEmail)->subject('Verify your new OolaEdNerve email address'));
            } catch (\Throwable $e) {
                report($e);
                app(AuditService::class)->record($request, 'external_person.email_change.delivery_failed', 'external_people', $person, ['email' => $oldEmail], ['email' => $newEmail], 'Verification email delivery failed.', $iid);
                return response()->json(['message' => 'The new email is set but verification delivery failed. Contact the administrator before using it to sign in.'], 503);
            }
            app(AuditService::class)->record($request, 'external_person.email_change.requested', 'external_people', $person, ['email' => $oldEmail], ['email' => $newEmail, 'verification_expires_at' => $emailChange->expires_at?->toISOString()], 'New sign-in email set; verification sent.', $iid);
        }

        app(AuditService::class)->record($request, 'visiting_faculty.updated', 'external_people', $person, null, ['changed_fields' => array_keys($data)], 'Visiting Faculty profile updated.', $iid);
        return response()->json([
            'person' => $person->fresh()->load('user'),
            'email_verification_pending' => (bool) $emailChange,
            'message' => $emailChange ? 'Profile updated. Verification link sent to the new email address.' : 'Visiting Faculty profile updated.',
        ]);
    }

    public function deactivate(Request $request, int $id)
    {
        $this->authorizeManage($request);
        $person = ExternalPersonProfile::where('institution_id', $this->institution($request))
            ->where('person_type', 'visiting_faculty')->findOrFail($id);
        $person->update(['is_active' => false]);
        app(AuditService::class)->record($request, 'visiting_faculty.deactivated', 'external_people', $person, ['is_active' => true], ['is_active' => false], 'Visiting Faculty profile deactivated.', $this->institution($request));
        return response()->json(['message' => 'Visiting Faculty profile deactivated.', 'person' => $person->fresh()]);
    }
}
