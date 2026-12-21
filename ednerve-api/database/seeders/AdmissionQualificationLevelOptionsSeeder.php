<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Adds the canonical qualification-level options to existing admission forms.
 *
 * This seeder is intentionally narrow: it does not rewrite form versions,
 * sections, field settings, or institution-customised options.
 */
class AdmissionQualificationLevelOptionsSeeder extends Seeder
{
    private const OPTIONS = [
        ['secondary', 'Secondary / 10th'],
        ['higher_secondary', 'Higher Secondary / 12th'],
        ['diploma', 'Diploma'],
        ['undergraduate', 'Undergraduate'],
        ['postgraduate', 'Postgraduate'],
        ['doctorate', 'Doctorate'],
        ['other', 'Other'],
    ];

    public function run(): void
    {
        $fields = DB::table('admission_form_fields')
            ->where('field_key', 'qualification_level')
            ->whereIn('field_type', ['select', 'dropdown', 'radio'])
            ->get(['id', 'institution_id']);

        foreach ($fields as $field) {
            foreach (self::OPTIONS as $order => [$value, $label]) {
                DB::table('admission_form_field_options')->updateOrInsert(
                    [
                        'field_id' => $field->id,
                        'option_value' => $value,
                    ],
                    [
                        'institution_id' => $field->institution_id,
                        'option_label' => $label,
                        'sort_order' => $order + 1,
                        'is_active' => true,
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        }
    }
}
