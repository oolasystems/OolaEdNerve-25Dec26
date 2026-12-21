<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class InstitutionSeeder extends Seeder
{
    public function run(): void
    {
        $institutions = [
            [
                'code' => 'AMU',
                'name' => 'Aligarh Muslim University',
                'slug' => 'amu',
                'institution_type' => 'university',
                'city' => 'Aligarh',
                'state' => 'Uttar Pradesh',
                'applicant_portal_origin' => 'https://oolasystems.com',
                'applicant_portal_entry_path' => '/products/ednerve/portal?institution_code=AMU&path=%2Fapply%2FAMU',
            ],
            [
                'code' => 'JNU',
                'name' => 'Jawaharlal Nehru University',
                'slug' => 'jnu',
                'institution_type' => 'university',
                'city' => 'New Delhi',
                'state' => 'Delhi',
                'applicant_portal_origin' => 'https://oolasystems.com',
                'applicant_portal_entry_path' => '/products/ednerve/portal?institution_code=JNU&path=%2Fapply%2FJNU',
            ],
            [
                'code' => 'JMI',
                'name' => 'Jamia Millia Islamia',
                'slug' => 'jmi',
                'institution_type' => 'university',
                'city' => 'New Delhi',
                'state' => 'Delhi',
                'applicant_portal_origin' => 'https://oolasystems.com',
                'applicant_portal_entry_path' => '/products/ednerve/portal?institution_code=JMI&path=%2Fapply%2FJMI',
            ],
            [
                'code' => 'JSPM',
                'name' => 'JSPM Group of Institutions',
                'slug' => 'jspm',
                'institution_type' => 'college_group',
                'city' => 'Pune',
                'state' => 'Maharashtra',
                'applicant_portal_origin' => 'https://oolasystems.com',
                'applicant_portal_entry_path' => '/products/ednerve/portal?institution_code=JSPM&path=%2Fapply%2FJSPM',
            ],
            [
                'code' => 'SPPU',
                'name' => 'Savitribai Phule Pune University',
                'slug' => 'sppu',
                'institution_type' => 'university',
                'city' => 'Pune',
                'state' => 'Maharashtra',
                'applicant_portal_origin' => 'https://oolasystems.com',
                'applicant_portal_entry_path' => '/products/ednerve/portal?institution_code=SPPU&path=%2Fapply%2FSPPU',
            ],
        ];

        foreach ($institutions as $institution) {
            DB::table('institutions')->updateOrInsert(
                ['code' => $institution['code']],
                array_merge($institution, [
                    'country' => 'India',
                    'student_identifier_configuration' => json_encode($institution['code'] === 'JSPM'
                        ? [
                            'enabled' => true,
                            'label' => 'Permanent Registration Number',
                            'separator' => '',
                            'sequence' => ['length' => 4, 'start' => 1, 'scope' => ['year', 'school', 'programme']],
                            'components' => [
                                ['type' => 'level', 'use_mapping' => true, 'mapping_required' => true],
                                ['type' => 'year', 'format' => 'YY'],
                                ['type' => 'school', 'use_mapping' => true, 'mapping_required' => true],
                                ['type' => 'programme', 'use_mapping' => true, 'mapping_required' => true],
                                ['type' => 'sequence', 'length' => 4],
                            ],
                        ]
                        : [
                            'enabled' => true,
                            'label' => 'Permanent Registration Number',
                            'separator' => '-',
                            'sequence' => ['length' => 6, 'start' => 1, 'scope' => ['year']],
                            'components' => [
                                ['type' => 'static', 'value' => 'STU', 'separator_before' => ''],
                                ['type' => 'static', 'value' => strtoupper($institution['code'])],
                                ['type' => 'year', 'format' => 'YYYY'],
                                ['type' => 'sequence', 'length' => 6],
                            ],
                        ], JSON_THROW_ON_ERROR),
                    'status' => 'active',
                    'updated_at' => now(),
                    'created_at' => now(),
                ])
            );
        }
    }
}
