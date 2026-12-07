<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable([
    'kind',
    'name',
    'description',
    'is_active',
    'created_by',
])]
class WorkflowSpace extends Model
{
    /** @var list<string> */
    public const KINDS = ['project', 'group'];

    protected $table = 'workflow_spaces';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'created_by' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'workflow_space_user', 'space_id', 'user_id')
            ->withTimestamps();
    }

    public function templates(): BelongsToMany
    {
        return $this->belongsToMany(WorkflowTemplate::class, 'workflow_template_space', 'space_id', 'template_id');
    }

    public function tasks(): BelongsToMany
    {
        return $this->belongsToMany(WorkflowTask::class, 'workflow_task_space', 'space_id', 'task_id');
    }
}
