<?php

namespace App\Services;

use App\Models\AcademicSession;
use App\Models\Institution;
use App\Models\Programme;
use App\Models\StudentEnrolment;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class StudentIdentifierService
{
    public const COMPONENT_TYPES = ['static', 'year', 'level', 'faculty', 'school', 'department', 'programme', 'sequence'];

    public function defaultConfiguration(string $institutionCode): array
    {
        return [
            'enabled' => true,
            'label' => 'Permanent Registration Number',
            'separator' => '-',
            'sequence' => ['length' => 6, 'start' => 1, 'scope' => ['year']],
            'components' => [
                ['type' => 'static', 'value' => 'STU', 'separator_before' => ''],
                ['type' => 'static', 'value' => strtoupper($institutionCode)],
                ['type' => 'year', 'format' => 'YYYY'],
                ['type' => 'sequence', 'length' => 6],
            ],
        ];
    }

    public function validateConfiguration(array $configuration): array
    {
        $errors = [];
        $components = $configuration['components'] ?? [];
        if (!is_array($components) || count($components) < 2) {
            $errors['components'] = 'Add at least two identifier components.';
        } else {
            $yearFormats = [];
            $yearCount = 0;
            $sequenceCount = 0;
            foreach ($components as $index => $component) {
                $type = $component['type'] ?? '';
                if (!in_array($type, self::COMPONENT_TYPES, true)) {
                    $errors["components.{$index}.type"] = 'Unsupported component type.';
                    continue;
                }
                if ($type === 'year') {
                    $format = $component['format'] ?? 'YYYY';
                    if (!in_array($format, ['YY', 'YYYY'], true)) {
                        $errors["components.{$index}.format"] = 'Year format must be YY or YYYY.';
                    }
                    $yearFormats[] = $format;
                    $yearCount++;
                }
                if ($type === 'sequence') {
                    $sequenceCount++;
                    $length = (int) ($component['length'] ?? $configuration['sequence']['length'] ?? 4);
                    if ($length < 1 || $length > 18) {
                        $errors["components.{$index}.length"] = 'Sequence length must be between 1 and 18.';
                    }
                }
                if ($type === 'static' && trim((string) ($component['value'] ?? '')) === '') {
                    $errors["components.{$index}.value"] = 'Static component value is required.';
                }
            }
            if (count(array_unique($yearFormats)) > 1 || $yearCount > 1) {
                $errors['components'] = 'Use only one year component: YY or YYYY.';
            }
            if ($sequenceCount !== 1) {
                $errors['components'] = 'Exactly one sequence component is required.';
            }
        }
        $separator = (string) ($configuration['separator'] ?? '');
        if (strlen($separator) > 5) $errors['separator'] = 'Separator cannot exceed 5 characters.';
        if ($errors) throw ValidationException::withMessages($errors);

        $configuration['enabled'] = (bool) ($configuration['enabled'] ?? true);
        $configuration['label'] = trim((string) ($configuration['label'] ?? 'Permanent Registration Number'));
        $configuration['separator'] = $separator;
        $configuration['sequence'] = array_merge(
            ['length' => 4, 'start' => 1, 'scope' => ['year']],
            is_array($configuration['sequence'] ?? null) ? $configuration['sequence'] : []
        );
        $allowedScopes = ['year', 'level', 'faculty', 'school', 'department', 'programme'];
        $configuration['sequence']['scope'] = array_values(array_intersect(
            $allowedScopes,
            (array) $configuration['sequence']['scope']
        ));
        $configuration['sequence']['length'] = max(1, min(18, (int) $configuration['sequence']['length']));
        $configuration['sequence']['start'] = max(1, (int) $configuration['sequence']['start']);
        return $configuration;
    }

    public function preview(
        Institution $institution,
        Programme $programme,
        AcademicSession $session,
        int $admissionYear,
        ?array $configuration = null
    ): array {
        $this->assertTenantContext($institution, $programme, $session);
        $configuration = $this->configuration($institution, $configuration);
        if (!($configuration['enabled'] ?? false)) {
            throw new RuntimeException('Student identifier generation is disabled for this institution.');
        }
        $resolved = $this->resolveComponents($institution, $programme, $session, $admissionYear, $configuration);
        $sequenceComponent = collect($configuration['components'])->firstWhere('type', 'sequence');
        $start = max(1, (int) ($configuration['sequence']['start'] ?? 1));
        $length = (int) ($sequenceComponent['length'] ?? $configuration['sequence']['length'] ?? 4);
        $scopeKey = $this->sequenceScopeKey($configuration, $resolved);
        $last = DB::table('student_identifier_sequences')
            ->where('institution_id', $institution->id)
            ->where('identifier_type', 'prn')
            ->where('scope_key', $scopeKey)
            ->value('last_value');
        $next = max($start, ((int) $last) + 1);
        $resolved['sequence'] = str_pad((string) $next, $length, '0', STR_PAD_LEFT);
        return $this->format($configuration, $resolved);
    }

    public function issue(
        Institution $institution,
        Programme $programme,
        AcademicSession $session,
        StudentEnrolment $enrolment,
        ?array $configuration = null
    ): string {
        return DB::transaction(function () use ($institution, $programme, $session, $enrolment, $configuration) {
            // A tenant-row lock serializes sequence creation even when the scope row does not yet exist.
            DB::table('institutions')->where('id', $institution->id)->lockForUpdate()->first();
            $this->assertTenantContext($institution, $programme, $session, $enrolment);
            $config = $this->configuration($institution, $configuration);
            if (!($config['enabled'] ?? false)) {
                throw new RuntimeException('Student identifier generation is disabled for this institution.');
            }

            if ($enrolment->prn) return $enrolment->prn;

            $year = $session->start_date
                ? (int) Carbon::parse($session->start_date)->format('Y')
                : (int) now()->format('Y');
            $resolved = $this->resolveComponents($institution, $programme, $session, $year, $config);
            $scopeKey = $this->sequenceScopeKey($config, $resolved);
            $sequenceComponent = collect($config['components'])->firstWhere('type', 'sequence');
            $length = (int) ($sequenceComponent['length'] ?? $config['sequence']['length'] ?? 4);
            $start = max(1, (int) ($config['sequence']['start'] ?? 1));

            DB::table('student_identifier_sequences')->insertOrIgnore([
                'institution_id' => $institution->id,
                'identifier_type' => 'prn',
                'scope_key' => $scopeKey,
                'last_value' => $start - 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $counter = DB::table('student_identifier_sequences')
                ->where('institution_id', $institution->id)
                ->where('identifier_type', 'prn')
                ->where('scope_key', $scopeKey)
                ->lockForUpdate()
                ->first();
            if (!$counter) throw new RuntimeException('Unable to allocate the student identifier sequence.');

            $next = max($start, ((int) $counter->last_value) + 1);
            if (strlen((string) $next) > $length) {
                throw new RuntimeException("The PRN sequence is exhausted for scope {$scopeKey}.");
            }
            DB::table('student_identifier_sequences')->where('id', $counter->id)->update([
                'last_value' => $next,
                'updated_at' => now(),
            ]);

            $resolved['sequence'] = str_pad((string) $next, $length, '0', STR_PAD_LEFT);
            $formatted = $this->format($config, $resolved);
            $duplicate = DB::table('student_enrolments')
                ->where('institution_id', $institution->id)
                ->where('prn', $formatted['identifier'])
                ->where('id', '<>', $enrolment->id)
                ->exists();
            if ($duplicate) throw new RuntimeException('The generated PRN already exists. Retry enrolment to allocate the next sequence.');

            $enrolment->forceFill([
                'prn' => $formatted['identifier'],
                'identifier_rule_snapshot' => $config,
                'identifier_components_snapshot' => $formatted['components'],
            ])->save();

            return $formatted['identifier'];
        }, 3);
    }

    public function configuration(Institution $institution, ?array $configuration = null): array
    {
        $configuration ??= $institution->student_identifier_configuration;
        if (!$configuration) $configuration = $this->defaultConfiguration((string) $institution->code);
        return $this->validateConfiguration($configuration);
    }

    private function sequenceScopeKey(array $configuration, array $resolved): string
    {
        $scopeParts = [];
        foreach (($configuration['sequence']['scope'] ?? ['year']) as $scopeType) {
            $scopeParts[] = $scopeType . '=' . ($resolved[$scopeType] ?? 'all');
        }
        return implode('|', $scopeParts) ?: 'institution';
    }

    private function assertTenantContext(Institution $institution, Programme $programme, AcademicSession $session, ?StudentEnrolment $enrolment = null): void
    {
        $tenantId = (int) $institution->id;
        if ((int) $programme->institution_id !== $tenantId || (int) $session->institution_id !== $tenantId) {
            throw new RuntimeException('Student identifier context crosses institution boundaries.');
        }
        if ($enrolment && ((int) $enrolment->institution_id !== $tenantId
            || (int) $enrolment->programme_id !== (int) $programme->id
            || (int) $enrolment->academic_session_id !== (int) $session->id)) {
            throw new RuntimeException('Student enrolment does not belong to the supplied institution, programme and session.');
        }
    }

    private function resolveComponents(Institution $institution, Programme $programme, AcademicSession $session, int $year, array $config): array
    {
        $programme->loadMissing(['academicUnit.school.faculty', 'academicUnit.faculty']);
        $unit = $programme->academicUnit;
        $school = $unit?->school;
        $faculty = $unit?->faculty ?: $school?->faculty;
        $source = [
            'year' => (string) $year,
            'level' => strtoupper((string) $programme->level),
            'faculty' => (string) ($faculty?->code ?? ''),
            'school' => (string) ($school?->code ?? ''),
            'department' => (string) ($unit?->code ?? ''),
            'programme' => (string) $programme->code,
        ];
        $resolved = $source;
        foreach ($config['components'] as $component) {
            $type = $component['type'];
            if (!in_array($type, ['level', 'faculty', 'school', 'department', 'programme'], true)) continue;
            $raw = $source[$type] ?? '';
            if ($raw === '') throw new RuntimeException("The programme is missing the academic master value required for PRN component: {$type}.");
            if (($component['use_mapping'] ?? false) || ($component['mapping_required'] ?? false)) {
                $mapping = DB::table('prn_code_mappings')
                    ->where('institution_id', $institution->id)
                    ->where('mapping_type', $type)
                    ->where('source_code', strtoupper(trim($raw)))
                    ->where('is_active', true)
                    ->value('prn_code');
                if ($mapping !== null) $raw = (string) $mapping;
                elseif ($component['mapping_required'] ?? false) {
                    throw new RuntimeException("Missing active PRN mapping for {$type}: {$source[$type]}. Configure the institution's identifier mappings.");
                }
            }
            $resolved[$type] = $raw;
        }
        return $resolved;
    }

    private function format(array $config, array $resolved): array
    {
        $parts = [];
        $snapshot = [];
        foreach ($config['components'] as $component) {
            $type = $component['type'];
            $value = match ($type) {
                'static' => (string) $component['value'],
                'year' => ($component['format'] ?? 'YYYY') === 'YY'
                    ? substr((string) $resolved['year'], -2)
                    : (string) $resolved['year'],
                'sequence' => (string) ($resolved['sequence'] ?? ''),
                default => (string) ($resolved[$type] ?? ''),
            };
            if ($value === '') throw new RuntimeException("Unable to resolve PRN component: {$type}.");
            $separator = array_key_exists('separator_before', $component)
                ? (string) $component['separator_before']
                : (string) ($config['separator'] ?? '');
            $parts[] = ($parts ? $separator : '') . $value;
            $snapshot[$type][] = $value;
        }
        return ['identifier' => implode('', $parts), 'components' => $snapshot];
    }
}
