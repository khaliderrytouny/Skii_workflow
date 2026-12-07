<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'week_iso',
    'scope',
    'body',
    'updated_by',
])]
class WorkflowGoal extends Model
{
    protected $table = 'workflow_goals';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'week_iso' => 'date:Y-m-d',
            'updated_by' => 'integer',
        ];
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
