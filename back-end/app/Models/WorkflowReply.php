<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'message_id',
    'user_id',
    'body',
])]
class WorkflowReply extends Model
{
    protected $table = 'workflow_replies';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'message_id' => 'integer',
            'user_id' => 'integer',
        ];
    }

    public function message(): BelongsTo
    {
        return $this->belongsTo(WorkflowMessage::class, 'message_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
