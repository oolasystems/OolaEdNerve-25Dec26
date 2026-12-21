<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdmissionApplicant;
use App\Models\Institution;
use App\Models\AdmissionApplicantVerificationToken;
use App\Notifications\AdmissionApplicantPasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ApplicantPasswordController extends Controller
{
    private const TOKEN_TTL_MINUTES = 30;
    private const MAX_TOKEN_ATTEMPTS = 5;

    public function requestReset(Request $request): JsonResponse
    {
        $request->merge(['email' => trim((string) $request->input('email'))]);
        $validated = $request->validate([
            'institution_code' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email:rfc', 'max:190'],
        ]);

        $institution = Institution::query()
            ->where('status', 'active')
            ->where(fn ($query) => $query
                ->where('slug', $validated['institution_code'])
                ->orWhere('code', strtoupper($validated['institution_code'])))
            ->first();

        $applicant = $institution
            ? AdmissionApplicant::query()
                ->where('institution_id', $institution->id)
                ->where('normalized_email', mb_strtolower($validated['email']))
                ->whereNotNull('email_verified_at')
                ->where('status', 'active')
                ->first()
            : null;

        if ($applicant) {
            $token = Str::random(64);

            DB::transaction(function () use ($applicant, $token) {
                AdmissionApplicantVerificationToken::query()
                    ->where('institution_id', $applicant->institution_id)
                    ->where('applicant_id', $applicant->id)
                    ->where('purpose', 'password_reset')
                    ->whereNull('consumed_at')
                    ->update(['consumed_at' => now(), 'updated_at' => now()]);

                AdmissionApplicantVerificationToken::create([
                    'institution_id' => $applicant->institution_id,
                    'applicant_id' => $applicant->id,
                    'purpose' => 'password_reset',
                    'token_hash' => hash('sha256', $token),
                    'expires_at' => now()->addMinutes(self::TOKEN_TTL_MINUTES),
                ]);
            });

            try {
                $institutionName = $institution->name;
                $origin = rtrim((string) $institution->applicant_portal_origin, '/');
                $entryPath = (string) $institution->applicant_portal_entry_path;

                if ($origin === '' || $entryPath === '') {
                    throw new \RuntimeException('Applicant portal origin and entry path must be configured.');
                }

                $parts = parse_url($entryPath);
                if (
                    !is_array($parts) || !isset($parts['path'])
                    || !str_starts_with($parts['path'], '/')
                    || str_starts_with($parts['path'], '//')
                    || isset($parts['scheme']) || isset($parts['host']) || isset($parts['fragment'])
                ) {
                    throw new \RuntimeException('Invalid applicant portal entry path configuration.');
                }

                $query = [];
                if (!empty($parts['query'])) {
                    parse_str($parts['query'], $query);
                }

                $query['institution_code'] = $institution->code;
                $query['path'] = '/apply/'.rawurlencode($institution->code).'/reset-password?'
                    .http_build_query(['email' => $applicant->email, 'token' => $token]);
                $url = $origin.$parts['path'].'?'.http_build_query($query);

                $applicant->notify(new AdmissionApplicantPasswordReset($url, $institutionName));
            } catch (\Throwable $exception) {
                Log::error('Applicant password reset email failed to send', [
                    'applicant_id' => $applicant->id,
                    'institution_id' => $institution->id,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        return response()->json([
            'message' => 'If an active applicant account matches those details, a password reset email will be sent.',
        ], 202);
    }

    public function reset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'institution_code' => ['required', 'string', 'max:80'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'token' => ['required', 'string', 'size:64'],
            'password' => ['required', 'string', 'min:12', 'max:128', 'confirmed'],
        ]);

        $institution = Institution::query()
            ->where('status', 'active')
            ->where(fn ($query) => $query
                ->where('slug', $validated['institution_code'])
                ->orWhere('code', strtoupper($validated['institution_code'])))
            ->first();

        $applicant = $institution
            ? AdmissionApplicant::query()
                ->where('institution_id', $institution->id)
                ->where('normalized_email', mb_strtolower(trim($validated['email'])))
                ->whereNotNull('email_verified_at')
                ->where('status', 'active')
                ->first()
            : null;

        if (! $applicant) {
            throw ValidationException::withMessages([
                'token' => ['The password reset link is invalid or has expired.'],
            ]);
        }

        $reset = DB::transaction(function () use ($applicant, $validated) {
            $record = AdmissionApplicantVerificationToken::query()
                ->where('institution_id', $applicant->institution_id)
                ->where('applicant_id', $applicant->id)
                ->where('purpose', 'password_reset')
                ->whereNull('consumed_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if (! $record || $record->expires_at->isPast() || $record->attempt_count >= self::MAX_TOKEN_ATTEMPTS) {
                return false;
            }

            if (! hash_equals($record->token_hash, hash('sha256', $validated['token']))) {
                $record->increment('attempt_count');
                return false;
            }

            $record->forceFill(['consumed_at' => now()])->save();
            $applicant->password = $validated['password'];
            $applicant->save();
            $applicant->tokens()->delete();

            return true;
        });

        if (! $reset) {
            throw ValidationException::withMessages([
                'token' => ['The password reset link is invalid or has expired.'],
            ]);
        }

        return response()->json([
            'message' => 'Your password has been reset. You can now sign in.',
        ]);
    }
}
