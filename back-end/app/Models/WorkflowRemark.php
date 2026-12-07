<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'week_iso',
    'user_id',
    'body',
])]
class WorkflowRemark extends Model
{
    protected $table = 'workflow_remarks';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'week_iso' => 'date:Y-m-d',
            'user_id' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
