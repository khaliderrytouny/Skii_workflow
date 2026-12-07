<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'title',
    'detail',
    'time_label',
    'tone',
    'icon',
])]
class CrmActivity extends Model
{
    /** @var list<string> */
    public const TONES = ['green', 'blue', 'amber', 'purple'];

    /** @var list<string> */
    public const ICONS = ['payment', 'quote', 'campaign', 'prospect', 'project'];

    protected $table = 'crm_activities';

    /**
     * Record a recent CRM activity entry consistently across controllers.
     */
    public static function record(string $title, string $detail, string $tone = 'blue', string $icon = 'project'): self
    {
        return self::query()->create([
            'title' => $title,
            'detail' => $detail,
            'time_label' => 'À l’instant',
            'tone' => $tone,
            'icon' => $icon,
        ]);
    }
}
