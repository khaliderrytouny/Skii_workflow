<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable([
    'week_iso',
    'user_id',
    'template_id',
    'title',
    'detail',
    'due_date',
    'status',
    'links',
    'note',
    'feedback',
    'validated_by',
    'validated_at',
])]
class WorkflowTask extends Model
{
    /** @var list<string> */
    public const STATUSES = ['todo', 'doing', 'review', 'correction', 'blocked', 'done'];

    protected $table = 'workflow_tasks';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'week_iso' => 'date:Y-m-d',
            'user_id' => 'integer',
            'template_id' => 'integer',
            'due_date' => 'date:Y-m-d',
            'validated_by' => 'integer',
            'validated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(WorkflowTemplate::class, 'template_id');
    }

    public function validator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validated_by');
    }

    public function spaces(): BelongsToMany
    {
        return $this->belongsToMany(WorkflowSpace::class, 'workflow_task_space', 'task_id', 'space_id');
    }
}
