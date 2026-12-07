<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'title',
    'assignee',
    'scheduled_time',
    'priority',
    'done',
    'task_date',
])]
class CrmDailyTask extends Model
{
    /** @var list<string> */
    public const PRIORITIES = ['high', 'med', 'low'];

    protected $table = 'crm_daily_tasks';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'done' => 'boolean',
            'task_date' => 'date:Y-m-d',
        ];
    }
}
