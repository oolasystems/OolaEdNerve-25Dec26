<?php

namespace App\Providers;

use App\Events\AdmissionNotificationEvent;
use App\Events\AcademicNotificationEvent;
use App\Events\DomainNotificationRequested;
use App\Events\ExaminationNotificationEvent;
use App\Events\FinanceNotificationEvent;
use App\Events\InstitutionAdminNotificationEvent;
use App\Events\MentoringNotificationEvent;
use App\Events\TimetableAttendanceNotificationEvent;
use App\Listeners\AcademicNotificationListener;
use App\Listeners\AdmissionNotificationListener;
use App\Listeners\DispatchDomainNotification;
use App\Listeners\ExaminationNotificationListener;
use App\Listeners\FinanceNotificationListener;
use App\Listeners\InstitutionAdminNotificationListener;
use App\Listeners\MentoringNotificationListener;
use App\Listeners\TimetableAttendanceNotificationListener;
use App\Models\Notification;
use App\Models\User;
use App\BulkData\BulkDataRegistry;
use App\BulkData\BulkDataFileService;
use App\BulkData\Definitions\AcademicMasterDefinition;
use App\BulkData\Definitions\AdmissionApplicantBulkDefinition;
use App\Observers\NotificationObserver;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(BulkDataFileService::class);
        $this->app->singleton(BulkDataRegistry::class, function ($app) {
            $registry = new BulkDataRegistry();
            foreach (['faculties', 'schools', 'academic_units', 'programmes', 'subjects', 'programme_course_structures'] as $resource) {
                $registry->register(new AcademicMasterDefinition($resource));
            }
            $registry->register(new AdmissionApplicantBulkDefinition());
            return $registry;
        });
    }

    public function boot(): void
    {
        Notification::observe(NotificationObserver::class);
        Event::listen(DomainNotificationRequested::class, DispatchDomainNotification::class);
        Event::listen(AdmissionNotificationEvent::class, AdmissionNotificationListener::class);
        Event::listen(AcademicNotificationEvent::class, AcademicNotificationListener::class);
        Event::listen(ExaminationNotificationEvent::class, ExaminationNotificationListener::class);
        Event::listen(TimetableAttendanceNotificationEvent::class, TimetableAttendanceNotificationListener::class);
        Event::listen(MentoringNotificationEvent::class, MentoringNotificationListener::class);
        Event::listen(FinanceNotificationEvent::class, FinanceNotificationListener::class);
        Event::listen(InstitutionAdminNotificationEvent::class, InstitutionAdminNotificationListener::class);

        RateLimiter::for('auth-login', function (Request $request) {
            $email = strtolower((string) $request->input('email', ''));
            $key = $email . '|' . $request->ip();

            return Limit::perMinute(5)->by($key);
        });

        RateLimiter::for('public-apply', function (Request $request) {
            return Limit::perMinute(20)->by($request->ip());
        });

        // Application-status lookup uses application number + date of birth.
        // Apply a stricter dedicated limit to reduce credential-guessing risk
        // without slowing down legitimate public application submissions.
        RateLimiter::for('public-status', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('applicant-login', function (Request $request) {
            $institution = strtoupper(trim((string) $request->input('institution_code', '')));
            $email = mb_strtolower(trim((string) $request->input('email', '')));

            return Limit::perMinute(5)->by($institution.'|'.$email.'|'.$request->ip());
        });

        RateLimiter::for('applicant-register', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        RateLimiter::for('applicant-verify', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('applicant-resend', function (Request $request) {
            return Limit::perHour(3)->by($request->ip().'|'.strtolower((string) $request->input('email')));
        });

        RateLimiter::for('applicant-password-reset', function (Request $request) {
            $institution = strtoupper(trim((string) $request->input('institution_code', '')));
            $email = mb_strtolower(trim((string) $request->input('email', '')));

            return Limit::perHour(3)->by($institution.'|'.$email.'|'.$request->ip());
        });

        ResetPassword::createUrlUsing(function (User $user, string $token): string {
            $frontendUrl = rtrim(
                (string) config('app.frontend_url', 'http://localhost:5173'),
                '/'
            );

            return $frontendUrl.'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });
    }
}
