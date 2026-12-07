<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'client_id',
    'title',
    'client_name',
    'service',
    'priority',
    'column_name',
    'assignee',
    'due_date',
])]
class CrmKanbanTask extends Model
{
    /** @var list<string> */
    public const PRIORITIES = ['high', 'med', 'low'];

    /** @var list<string> */
    public const COLUMNS = ['todo', 'doing', 'review', 'done'];

    protected $table = 'crm_kanban_tasks';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }
}
