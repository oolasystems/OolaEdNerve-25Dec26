<?php

namespace Database\Seeders;

use App\Models\Institution;
use App\Models\NotificationTemplate;
use App\Services\NotificationCatalog;
use Illuminate\Database\Seeder;

class NotificationTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $templates = NotificationCatalog::defaultTemplates();
        $institutions = Institution::query()->pluck('id');

        foreach ($institutions as $institutionId) {
            foreach ($templates as $template) {
                NotificationTemplate::firstOrCreate(
                    [
                        'institution_id' => $institutionId,
                        'key' => $template['key'],
                    ],
                    [
                        'category' => $template['category'],
                        'name' => $template['name'],
                        'channel' => $template['channel'],
                        'subject' => $template['subject'],
                        'title' => $template['title'],
                        'body' => $template['body'],
                        'variables' => $template['variables'],
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
