<?php

namespace App\Http\Controllers\Api;

use App\Events\DomainNotificationRequested;
use App\Http\Controllers\Controller;
use App\Models\AdmissionIntake;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdmissionOperationsController extends Controller
{
    private function institution(Request $request, string $permission = 'admissions.selection.manage'): int
    {
        $user = $request->user();
        abort_unless($user && $user->isInstitutionUser() && $user->institution_id, 403);
        $allowed = $user->isInstitutionAdmin() || DB::table('user_role_assignments as ura')
            ->join('roles as r', 'r.id', '=', 'ura.role_id')
            ->join('role_permission as rp', 'rp.role_id', '=', 'r.id')
            ->join('permissions as p', 'p.id', '=', 'rp.permission_id')
            ->where('ura.user_id', $user->id)->where('ura.institution_id', $user->institution_id)
            ->where('ura.status', 'active')->where('r.status', 'active')->where('p.status', 'active')
            ->where('p.code', $permission)->exists();
        abort_unless($allowed, 403);
        return (int) $user->institution_id;
    }

    private function intake(int $institutionId, int $intakeId): object
    {
        return AdmissionIntake::where('institution_id', $institutionId)->findOrFail($intakeId);
    }

    public function policy(Request $request, int $intakeId)
    {
        $institutionId = $this->institution($request, 'admissions.intakes.view');
        $this->intake($institutionId, $intakeId);
        $policy = DB::table('admission_intake_policies')->where('institution_id', $institutionId)->where('intake_id', $intakeId)->first();
        return response()->json(['policy' => $policy ? [
            'reservation_rules' => json_decode($policy->reservation_rules ?: '[]', true),
            'merit_tie_breakers' => json_decode($policy->merit_tie_breakers ?: '[]', true),
            'fee_policy' => json_decode($policy->fee_policy ?: '{}', true),
        ] : ['reservation_rules' => [], 'merit_tie_breakers' => ['higher_entrance_percentile', 'higher_academic_percentage', 'higher_english_percentage', 'earlier_submission', 'application_number'], 'fee_policy' => ['application_fee_required' => true, 'seat_acceptance_fee' => 0, 'currency' => 'INR']]]);
    }

    public function savePolicy(Request $request, int $intakeId)
    {
        $institutionId = $this->institution($request, 'admissions.policy.manage');
        $this->intake($institutionId, $intakeId);
        $data = $request->validate([
            'reservation_rules' => ['sometimes', 'array'],
            'reservation_rules.*.category' => ['required_with:reservation_rules', 'string', 'max:80', 'not_regex:/^\s*$/'],
            'reservation_rules.*.seats' => ['required_with:reservation_rules', 'integer', 'min:0'],
            'merit_tie_breakers' => ['sometimes', 'array', 'min:1'],
            'merit_tie_breakers.*' => ['string', 'distinct', 'in:higher_entrance_percentile,higher_academic_percentage,higher_english_percentage,earlier_submission,application_number'],
            'fee_policy' => ['sometimes', 'array'],
            'fee_policy.application_fee_required' => ['sometimes', 'boolean'],
            'fee_policy.application_fee' => ['sometimes', 'numeric', 'min:0'],
            'fee_policy.seat_acceptance_fee' => ['sometimes', 'numeric', 'min:0'],
            'fee_policy.currency' => ['sometimes', 'string', 'in:INR'],
            'fee_policy.notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $rules = $data['reservation_rules'] ?? [];
        $categories = array_map(fn($r) => mb_strtolower(trim($r['category'])), $rules);
        abort_if(count($categories) !== count(array_unique($categories)), 422, 'Reservation categories must be unique.');
        $seatTotal = array_sum(array_map(fn($r) => (int) $r['seats'], $rules));
        abort_if($seatTotal > (int) $this->intake($institutionId, $intakeId)->seat_capacity, 422, 'Reserved seats cannot exceed intake capacity.');
        $existing = DB::table('admission_intake_policies')
            ->where('institution_id', $institutionId)->where('intake_id', $intakeId)->first();
        $currentReservationRules = $existing ? json_decode($existing->reservation_rules ?: '[]', true) : [];
        $currentTieBreakers = $existing ? json_decode($existing->merit_tie_breakers ?: '[]', true) : [];
        $currentFeePolicy = $existing ? json_decode($existing->fee_policy ?: '{}', true) : [];
        DB::table('admission_intake_policies')->updateOrInsert(
            ['institution_id' => $institutionId, 'intake_id' => $intakeId],
            [
                'reservation_rules' => json_encode(array_key_exists('reservation_rules', $data) ? $rules : $currentReservationRules),
                'merit_tie_breakers' => json_encode($data['merit_tie_breakers'] ?? ($currentTieBreakers ?: ['higher_entrance_percentile', 'higher_academic_percentage', 'higher_english_percentage', 'earlier_submission', 'application_number'])),
                'fee_policy' => json_encode(array_replace($currentFeePolicy, $data['fee_policy'] ?? [])),
                'updated_by' => $request->user()->id,
                'created_at' => $existing->created_at ?? now(),
                'updated_at' => now(),
            ]
        );
        return response()->json(['message' => 'Admission policy saved.']);
    }

    public function rounds(Request $request, int $intakeId)
    {
        $institutionId = $this->institution($request, 'admissions.counselling.manage');
        $this->intake($institutionId, $intakeId);
        return response()->json(['rounds' => DB::table('admission_counselling_rounds')->where('institution_id', $institutionId)->where('intake_id', $intakeId)->orderBy('round_number')->get()]);
    }

    public function createRound(Request $request, int $intakeId)
    {
        $institutionId = $this->institution($request, 'admissions.counselling.manage');
        $this->intake($institutionId, $intakeId);
        $data = $request->validate(['name' => ['required', 'string', 'max:180'], 'round_number' => ['required', 'integer', 'min:1', 'max:100'], 'starts_at' => ['nullable', 'date'], 'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at']]);
        $id = DB::transaction(function () use ($institutionId, $intakeId, $data) {
            // Serialise round-number creation for this intake; the database
            // unique key remains the final guard against duplicate rounds.
            AdmissionIntake::where('institution_id', $institutionId)
                ->whereKey($intakeId)
                ->lockForUpdate()
                ->firstOrFail();
            abort_if(
                DB::table('admission_counselling_rounds')
                    ->where('institution_id', $institutionId)
                    ->where('intake_id', $intakeId)
                    ->where('round_number', $data['round_number'])
                    ->exists(),
                422,
                'This counselling round number already exists for the intake.'
            );
            return DB::table('admission_counselling_rounds')->insertGetId(
                $data + [
                    'institution_id' => $institutionId,
                    'intake_id' => $intakeId, // Missing required column
                    'status' => 'draft',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        });
        return response()->json(['round' => DB::table('admission_counselling_rounds')->where('institution_id', $institutionId)->find($id)], 201);
    }

    public function allocate(Request $request, int $roundId)
    {
        $institutionId = $this->institution($request, 'admissions.counselling.manage');
        return DB::transaction(function () use ($request, $roundId, $institutionId) {
            $round = DB::table('admission_counselling_rounds')->where('institution_id', $institutionId)->lockForUpdate()->find($roundId);
            abort_unless($round, 404);
            // Lock the intake, not just this round, so two different rounds
            // cannot concurrently consume the same remaining seats/applications.
            AdmissionIntake::where('institution_id', $institutionId)
                ->whereKey($round->intake_id)
                ->lockForUpdate()
                ->firstOrFail();
            abort_unless($round->status === 'draft' || $round->status === 'open', 422, 'Only a draft/open counselling round can be allocated.');
            abort_if($round->starts_at && now()->lt($round->starts_at), 422, 'This counselling round has not started yet.');
            abort_if($round->ends_at && now()->gt($round->ends_at), 422, 'This counselling round has already ended.');
            $policy = DB::table('admission_intake_policies')->where('institution_id', $institutionId)->where('intake_id', $round->intake_id)->first();
            $rules = $policy ? json_decode($policy->reservation_rules ?: '[]', true) : [];
            $criteria = DB::table('admission_merit_criteria')->where('institution_id', $institutionId)->where('intake_id', $round->intake_id)->first();
            abort_unless($criteria, 422, 'Configure merit criteria first.');
            $latest = DB::table('admission_merit_lists')->where('institution_id', $institutionId)->where('intake_id', $round->intake_id)->where('status', 'published')->orderByDesc('id')->first();
            abort_unless($latest, 422, 'A published merit list is required before counselling allocation.');
            $existing = DB::table('admission_seat_allocations')->where('institution_id', $institutionId)->where('counselling_round_id', $roundId)->count();
            abort_if($existing > 0, 422, 'This round already has allocations.');
            // Expired offers release their seats for a later counselling round.
            $expiredOffers = DB::table('admission_offers as o')
                ->join('applications as a', function ($join) {
                    $join->on('a.id', '=', 'o.application_id')
                        ->on('a.institution_id', '=', 'o.institution_id');
                })
                ->where('o.institution_id', $institutionId)
                ->where('a.intake_id', $round->intake_id)
                ->where('o.status', 'issued')
                ->whereNotNull('o.expires_at')
                ->where('o.expires_at', '<', now())
                ->pluck('o.id');
            if ($expiredOffers->isNotEmpty()) {
                $expiredApplicationIds = DB::table('admission_offers')->where('institution_id', $institutionId)->whereIn('id', $expiredOffers)->pluck('application_id')->unique();
                DB::table('admission_offers')->where('institution_id', $institutionId)->whereIn('id', $expiredOffers)->update(['status' => 'expired', 'updated_at' => now()]);
                DB::table('admission_seat_allocations')->where('institution_id', $institutionId)->whereIn('application_id', function ($query) use ($institutionId, $expiredOffers) {
                    $query->select('application_id')->from('admission_offers')->where('institution_id', $institutionId)->whereIn('id', $expiredOffers);
                })->where('allocation_status', 'offered')->update(['allocation_status' => 'expired', 'updated_at' => now()]);
                DB::table('applications')->where('institution_id', $institutionId)->whereIn('id', function ($query) use ($institutionId, $expiredOffers) {
                    $query->select('application_id')->from('admission_offers')->where('institution_id', $institutionId)->whereIn('id', $expiredOffers);
                })->where('status', 'offered')->update(['status' => 'waitlisted', 'updated_at' => now()]);
                foreach ($expiredApplicationIds as $expiredApplicationId) {
                    DB::table('admission_application_events')->insert([
                        'institution_id' => $institutionId,
                        'application_id' => $expiredApplicationId,
                        'event_type' => 'admission_offer_expired',
                        'remarks' => 'Offer expired during the next counselling allocation cycle; application returned to waitlist.',
                        'actor_type' => 'system',
                        'actor_id' => null,
                        'metadata' => json_encode(['offer_ids' => $expiredOffers->all(), 'trigger_round_id' => $roundId]),
                        'occurred_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
            $capacity = (int) $this->intake($institutionId, (int)$round->intake_id)->seat_capacity;
            // Count only seats still offered or already accepted. Declined and
            // expired offers were released above. Legacy allocations are counted
            // conservatively by the allocator so total capacity cannot be exceeded.
            $occupied = DB::table('admission_seat_allocations as sa')
                ->join('admission_counselling_rounds as cr', function ($join) {
                    $join->on('cr.id', '=', 'sa.counselling_round_id')
                        ->on('cr.institution_id', '=', 'sa.institution_id');
                })
                ->where('sa.institution_id', $institutionId)
                ->where('cr.intake_id', $round->intake_id)
                ->whereIn('sa.allocation_status', ['offered', 'accepted'])
                ->select('sa.seat_pool', 'sa.seat_category', DB::raw('COUNT(*) as total'))
                ->groupBy('sa.seat_pool', 'sa.seat_category')
                ->get();

            abort_if(
                array_sum(array_map(static fn(array $rule): int => (int) $rule['seats'], $rules)) > $capacity,
                422,
                'Configured reserved seats exceed intake capacity.'
            );
            $seatCapacity = app(\App\Services\AdmissionSeatCapacityAllocator::class)
                ->remaining($capacity, $rules, $occupied);
            abort_if($seatCapacity['occupied_total'] >= $capacity, 422, 'The intake seat capacity has already been allocated.');
            $reservedAvailableByCategory = $seatCapacity['reserved_available'];
            $openSeats = $seatCapacity['open_available'];
            $entries = DB::table('admission_merit_list_entries as e')->join('applications as a', function ($j) {
                $j->on('a.id', '=', 'e.application_id')->on('a.institution_id', '=', 'e.institution_id');
            })
                ->where('e.institution_id', $institutionId)->where('e.merit_list_id', $latest->id)->whereNotIn('a.status', ['rejected', 'enrolled'])
                ->whereNotIn('e.selection_status', ['waitlisted', 'rejected'])
                ->whereNotExists(function ($query) use ($institutionId) {
                    $query->selectRaw('1')->from('admission_offers as existing_offer')
                        ->whereColumn('existing_offer.institution_id', 'a.institution_id')
                        ->whereColumn('existing_offer.application_id', 'a.id')
                        ->whereIn('existing_offer.status', ['issued', 'accepted']);
                })
                ->orderBy('e.rank')->get(['e.application_id', 'a.category']);
            $taken = [];
            $offers = [];
            foreach ($rules as $rule) {
                $categoryKey = mb_strtolower(trim((string) $rule['category']));
                $availableReserved = $reservedAvailableByCategory[$categoryKey] ?? 0;
                $count = 0;
                foreach ($entries as $entry) {
                    if ($count >= $availableReserved) break;
                    if (isset($taken[$entry->application_id]) || strcasecmp((string)$entry->category, (string)$rule['category']) !== 0) continue;
                    $taken[$entry->application_id] = true;
                    $offers[] = [$entry->application_id, $rule['category'], 'reserved'];
                    $count++;
                }
            }
            $openAllocated = 0;
            foreach ($entries as $entry) {
                // Unfilled reserved seats remain unfilled in this round; they are not
                // silently reassigned to the open category.
                if ($openAllocated >= $openSeats) break;
                if (isset($taken[$entry->application_id])) continue;
                $taken[$entry->application_id] = true;
                $offers[] = [$entry->application_id, null, 'open'];
                $openAllocated++;
            }
            foreach ($offers as [$applicationId, $category, $seatPool]) {
                DB::table('admission_seat_allocations')->insert([
                    'institution_id' => $institutionId,
                    'counselling_round_id' => $roundId,
                    'application_id' => $applicationId,
                    'seat_category' => $category,
                    'seat_pool' => $seatPool,
                    'allocation_status' => 'offered',
                    'allocated_at' => now(),
                    'response_deadline' => $round->ends_at,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $number = 'OFF-' . now()->format('Ymd') . '-' . Str::upper(Str::random(8));
                DB::table('admission_offers')->insert([
                    'institution_id' => $institutionId,
                    'application_id' => $applicationId,
                    'offer_number' => $number,
                    'offer_type' => 'provisional',
                    'status' => 'issued',
                    'conditions' => 'Subject to document and fee verification.',
                    'issued_at' => now(),
                    'expires_at' => $round->ends_at,
                    'issued_by' => $request->user()->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                DB::table('admission_application_events')->insert([
                    'institution_id' => $institutionId,
                    'application_id' => $applicationId,
                    'event_type' => 'admission_offer_issued',
                    'remarks' => 'Admission offer ' . $number . ' issued.',
                    'actor_type' => 'user',
                    'actor_id' => $request->user()->id,
                    'metadata' => json_encode(['offer_number' => $number, 'counselling_round_id' => $roundId, 'seat_category' => $category, 'seat_pool' => $seatPool, 'expires_at' => $round->ends_at]),
                    'occurred_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $application = DB::table('applications as a')
                    ->leftJoin('admission_applicants as applicant', function ($join) {
                        $join->on('applicant.id', '=', 'a.applicant_id')
                            ->on('applicant.institution_id', '=', 'a.institution_id');
                    })
                    ->where('a.institution_id', $institutionId)
                    ->where('a.id', $applicationId)
                    ->first(['a.application_number', 'a.first_name', 'a.email', 'applicant.email as applicant_email']);
                DB::table('applications')->where('institution_id', $institutionId)->where('id', $applicationId)->update(['status' => 'offered', 'updated_at' => now()]);
                if ($application) {
                    $notification = [
                        'email' => $application->applicant_email ?: $application->email,
                        'recipient_name' => $application->first_name ?: 'Applicant',
                        'application_number' => $application->application_number,
                        'offer_number' => $number,
                        'response_deadline' => $round->ends_at ? (string) $round->ends_at : 'As stated in the applicant portal',
                    ];
                    DB::afterCommit(static function () use ($institutionId, $applicationId, $roundId, $notification): void {
                        DomainNotificationRequested::dispatch(
                            templateKey: 'admissions.offer_issued',
                            institutionId: $institutionId,
                            email: $notification['email'],
                            recipientName: $notification['recipient_name'],
                            variables: [
                                'recipient_name' => $notification['recipient_name'],
                                'application_number' => $notification['application_number'],
                                'offer_number' => $notification['offer_number'],
                                'response_deadline' => $notification['response_deadline'],
                            ],
                            options: ['dedupe_key' => 'admissions:offer-issued:' . $applicationId . ':' . $roundId],
                        );
                    });
                }
            }
            DB::table('admission_counselling_rounds')->where('institution_id', $institutionId)->where('id', $roundId)->update(['status' => 'allocated', 'updated_at' => now()]);
            return response()->json(['message' => 'Counselling allocation completed.', 'offers_created' => count($offers)]);
        });
    }

    public function applicantOffers(Request $request)
    {
        $applicant = $request->user();
        abort_unless($applicant && $applicant instanceof \App\Models\AdmissionApplicant, 403);
        $offers = DB::table('admission_offers as o')
            ->join('applications as a', function ($join) {
                $join->on('a.id', '=', 'o.application_id')->on('a.institution_id', '=', 'o.institution_id');
            })
            ->where('a.institution_id', $applicant->institution_id)
            ->where('a.applicant_id', $applicant->id)
            ->orderByDesc('o.issued_at')
            ->get(['o.id', 'o.offer_number', 'o.offer_type', 'o.status', 'o.conditions', 'o.issued_at', 'o.expires_at', 'a.application_number']);
        return response()->json(['offers' => $offers]);
    }

    public function offerResponse(Request $request, int $offerId)
    {
        $user = $request->user();
        abort_unless($user && $user instanceof \App\Models\AdmissionApplicant, 403);
        $data = $request->validate(['response' => ['required', 'in:accepted,rejected'], 'remarks' => ['nullable', 'string', 'max:1000']]);
        return DB::transaction(function () use ($user, $offerId, $data) {
            $offer = DB::table('admission_offers')
                ->where('institution_id', $user->institution_id)
                ->where('id', $offerId)
                ->lockForUpdate()
                ->first();
            abort_unless($offer, 404);
            $application = DB::table('applications')
                ->where('institution_id', $user->institution_id)
                ->where('id', $offer->application_id)
                ->where('applicant_id', $user->id)
                ->first();
            abort_unless($application, 404);
            abort_unless($offer->status === 'issued', 422, 'This offer is no longer available or has already been answered.');
            abort_if(DB::table('admission_offer_responses')->where('institution_id', $user->institution_id)->where('offer_id', $offerId)->exists(), 422, 'A response has already been recorded for this offer.');
            if ($offer->expires_at && now()->greaterThan($offer->expires_at)) {
                DB::table('admission_offers')
                    ->where('institution_id', $user->institution_id)
                    ->where('id', $offerId)
                    ->update(['status' => 'expired', 'updated_at' => now()]);
                DB::table('admission_seat_allocations')
                    ->where('institution_id', $user->institution_id)
                    ->where('application_id', $application->id)
                    ->where('allocation_status', 'offered')
                    ->update(['allocation_status' => 'expired', 'updated_at' => now()]);
                DB::table('applications')
                    ->where('institution_id', $user->institution_id)
                    ->where('id', $application->id)
                    ->where('status', 'offered')
                    ->update(['status' => 'waitlisted', 'updated_at' => now()]);
                DB::table('admission_application_events')->insert([
                    'institution_id' => $user->institution_id,
                    'application_id' => $application->id,
                    'event_type' => 'admission_offer_expired',
                    'remarks' => 'Offer response deadline passed; application returned to waitlist.',
                    'actor_type' => 'applicant',
                    'actor_id' => $user->id,
                    'metadata' => json_encode(['offer_id' => $offerId]),
                    'occurred_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::afterCommit(static function () use ($user, $application, $offerId): void {
                    DomainNotificationRequested::dispatch(
                        templateKey: 'admissions.offer_expired',
                        institutionId: $user->institution_id,
                        email: $user->email,
                        recipientName: $user->full_name,
                        variables: [
                            'recipient_name' => $user->full_name,
                            'application_number' => $application->application_number,
                        ],
                        options: ['dedupe_key' => 'admissions:offer-expired:' . $offerId],
                    );
                });

                return response()->json(['message' => 'Offer response deadline has passed. The application has been returned to the waitlist.'], 410);
            }
            DB::table('admission_offer_responses')->insert(['institution_id' => $user->institution_id, 'offer_id' => $offerId, 'response' => $data['response'], 'remarks' => $data['remarks'] ?? null, 'responded_at' => now(), 'created_at' => now(), 'updated_at' => now()]);
            DB::table('admission_offers')->where('institution_id', $user->institution_id)->where('id', $offerId)->update(['status' => $data['response'], 'updated_at' => now()]);
            $allocation = DB::table('admission_seat_allocations')
                ->where('institution_id', $user->institution_id)
                ->where('application_id', $application->id)
                ->where('allocation_status', 'offered')
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();
            abort_unless($allocation, 422, 'The active seat allocation for this offer could not be found.');
            DB::table('admission_seat_allocations')
                ->where('institution_id', $user->institution_id)
                ->where('id', $allocation->id)
                ->update(['allocation_status' => $data['response'], 'updated_at' => now()]);
            DB::table('applications')->where('institution_id', $user->institution_id)->where('id', $application->id)->update([
                'status' => $data['response'] === 'accepted' ? 'admitted' : 'waitlisted',
                'updated_at' => now(),
            ]);
            DB::table('admission_application_events')->insert([
                'institution_id' => $user->institution_id,
                'application_id' => $application->id,
                'event_type' => 'admission_offer_' . $data['response'],
                'remarks' => 'Applicant ' . $data['response'] . ' the admission offer.',
                'actor_type' => 'applicant',
                'actor_id' => $user->id,
                'metadata' => json_encode(['offer_id' => $offerId, 'remarks' => $data['remarks'] ?? null]),
                'occurred_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::afterCommit(static function () use ($user, $application, $data, $offerId): void {
                DomainNotificationRequested::dispatch(
                    templateKey: 'admissions.offer_response_recorded',
                    institutionId: $user->institution_id,
                    email: $user->email,
                    recipientName: $user->full_name,
                    variables: [
                        'recipient_name' => $user->full_name,
                        'application_number' => $application->application_number,
                        'response' => $data['response'],
                    ],
                    options: ['dedupe_key' => 'admissions:offer-response:' . $offerId],
                );
            });
            return response()->json(['message' => 'Offer response recorded.']);
        });
    }

    public function csvTemplate(Request $request)
    {
        $this->institution($request, 'admissions.import.manage');
        return response()->streamDownload(function () {
            $stream = fopen('php://output', 'w');
            fputcsv($stream, ['first_name', 'last_name', 'email', 'phone', 'dob', 'category']);
            fclose($stream);
        }, 'admission-applications-template.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function importCsv(Request $request, int $intakeId)
    {
        $institutionId = $this->institution($request, 'admissions.import.manage');
        $this->intake($institutionId, $intakeId);
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:10240'], 'commit' => ['sometimes', 'boolean']]);
        $handle = fopen($request->file('file')->getRealPath(), 'r');
        abort_unless($handle, 422, 'Unable to read CSV.');
        $rawHeaders = fgetcsv($handle) ?: [];
        if (isset($rawHeaders[0])) {
            $rawHeaders[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $rawHeaders[0]);
        }
        $headers = array_map(fn($v) => Str::snake(trim((string) $v)), $rawHeaders);
        $required = ['first_name', 'last_name', 'email', 'phone', 'dob', 'category'];
        abort_if(count($headers) !== count(array_unique($headers)), 422, 'CSV contains duplicate column headings.');
        abort_if(array_diff($required, $headers), 422, 'CSV must include: ' . implode(', ', $required));
        $rows = [];
        $errors = [];
        $seenEmails = [];
        $line = 1;
        while (($values = fgetcsv($handle)) !== false) {
            $line++;
            if (count(array_filter($values, fn($v) => trim((string)$v) !== '')) === 0) continue;
            if (count($values) !== count($headers)) {
                $errors[] = "Row {$line}: column count does not match the CSV header.";
            }
            $row = array_combine($headers, array_pad(array_slice($values, 0, count($headers)), count($headers), ''));
            foreach ($required as $field) if (trim((string)($row[$field] ?? '')) === '') $errors[] = "Row {$line}: {$field} is required.";
            $row['email'] = trim((string) ($row['email'] ?? ''));
            if (!filter_var($row['email'], FILTER_VALIDATE_EMAIL)) $errors[] = "Row {$line}: invalid email.";
            $row['dob'] = trim((string) ($row['dob'] ?? ''));
            if ($row['dob'] !== '') {
                $dob = \DateTime::createFromFormat('!Y-m-d', $row['dob']);
                $dateErrors = \DateTime::getLastErrors();
                if (!$dob || ($dateErrors && ($dateErrors['warning_count'] || $dateErrors['error_count'])) || $dob->format('Y-m-d') !== $row['dob']) $errors[] = "Row {$line}: dob must be a valid date in YYYY-MM-DD format.";
            }
            $normalizedEmail = strtolower(trim((string)($row['email'] ?? '')));
            if ($normalizedEmail !== '' && isset($seenEmails[$normalizedEmail])) $errors[] = "Row {$line}: email is duplicated in this CSV (first seen on row {$seenEmails[$normalizedEmail]}).";
            elseif ($normalizedEmail !== '') $seenEmails[$normalizedEmail] = $line;
            $applicant = DB::table('admission_applicants')->where('institution_id', $institutionId)->where('normalized_email', $normalizedEmail)->whereNotNull('email_verified_at')->first();
            if (!$applicant) $errors[] = "Row {$line}: applicant must have a verified account before import.";
            if (DB::table('applications')->where('institution_id', $institutionId)->where('intake_id', $intakeId)->whereRaw('LOWER(email) = ?', [$normalizedEmail])->exists()) $errors[] = "Row {$line}: email already has an application.";
            $row['_applicant_id'] = $applicant?->id;
            if (count($rows) >= 5000) {
                fclose($handle);
                abort(422, 'CSV is limited to 5,000 rows.');
            }
            $rows[] = $row;
        }
        fclose($handle);
        if (!$request->boolean('commit')) return response()->json(['preview' => true, 'rows' => count($rows), 'errors' => $errors, 'valid' => count($errors) === 0]);
        if ($errors !== []) {
            return response()->json([
                'message' => 'CSV contains validation errors. No records were imported.',
                'errors' => $errors,
            ], 422);
        }
        $created = 0;
        DB::transaction(function () use ($rows, $institutionId, $intakeId, &$created) {
            // Serialize imports for this intake. The preview is intentionally
            // read-only, so repeat/concurrent commits must be rechecked here.
            AdmissionIntake::where('institution_id', $institutionId)
                ->whereKey($intakeId)
                ->lockForUpdate()
                ->firstOrFail();

            $emails = collect($rows)
                ->pluck('email')
                ->map(fn($email) => mb_strtolower(trim((string) $email)))
                ->unique()
                ->values();
            $alreadyImported = DB::table('applications')
                ->where('institution_id', $institutionId)
                ->where('intake_id', $intakeId)
                ->whereIn(DB::raw('LOWER(email)'), $emails)
                ->pluck('email')
                ->all();
            abort_if(
                $alreadyImported,
                422,
                'One or more applicants already have an application for this intake. Reconcile the CSV before retrying.'
            );

            foreach ($rows as $row) {
                $number = 'APP-' . now()->format('Y') . '-' . Str::upper(Str::random(10));
                DB::table('applications')->insert(['institution_id' => $institutionId, 'applicant_id' => $row['_applicant_id'], 'intake_id' => $intakeId, 'first_name' => trim($row['first_name']), 'last_name' => trim($row['last_name']), 'email' => strtolower(trim($row['email'])), 'phone' => trim($row['phone']), 'dob' => $row['dob'], 'category' => trim($row['category']), 'application_number' => $number, 'status' => 'new', 'created_at' => now(), 'updated_at' => now()]);
                $created++;
            }
        });
        return response()->json(['message' => 'CSV applications imported.', 'imported' => $created]);
    }
}
