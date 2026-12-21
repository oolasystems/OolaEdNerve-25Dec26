<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class SubjectCategorySeeder extends Seeder
{
    /**
     * Seed the curriculum category vocabulary for every institution.
     *
     * Labels intentionally preserve source abbreviations where the exact
     * institutional expansion has not yet been confirmed.
     */
    public function run(): void
    {
        $categories = [
            [
                'code' => 'BSC',
                'name' => 'Basic Science Course',
                'description' => 'Source curriculum category: BSC.',
            ],
            [
                'code' => 'ESC',
                'name' => 'Engineering Science Course',
                'description' => 'Source curriculum category: ESC.',
            ],
            [
                'code' => 'PCC',
                'name' => 'Programme Core Course',
                'description' => 'Source curriculum category: PCC.',
            ],
            [
                'code' => 'VSC',
                'name' => 'Vocational Skill Course',
                'description' => 'Source curriculum category: VSC.',
            ],
            [
                'code' => 'AEC',
                'name' => 'AEC (HSMC)',
                'description' => 'Source label retained. Confirm the institution-approved expansion before changing the display name.',
            ],
            [
                'code' => 'LC',
                'name' => 'Laboratory Course',
                'description' => 'Source curriculum category: LC.',
            ],
            [
                'code' => 'LLC',
                'name' => 'LLC',
                'description' => 'Source abbreviation retained; exact official expansion not supplied.',
            ],
            [
                'code' => 'IKS',
                'name' => 'IKS (HSMC)',
                'description' => 'Source label retained. Confirm the institution-approved expansion before changing the display name.',
            ],
            [
                'code' => 'IITP_FP_CEP',
                'name' => 'IITP / FP / CEP',
                'description' => 'Internship / Field Project / Community Engagement Programme.',
            ],
        ];

        foreach (DB::table('institutions')->get(['id']) as $institution) {
            foreach ($categories as $category) {
                DB::table('subject_categories')->updateOrInsert(
                    [
                        'institution_id' => $institution->id,
                        'code' => $category['code'],
                    ],
                    [
                        'name' => $category['name'],
                        'description' => $category['description'],
                        'status' => 'active',
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        }
    }
}
