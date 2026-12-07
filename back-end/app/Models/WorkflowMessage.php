<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'week_iso',
    'from_user_id',
    'title',
    'body',
    'links',
    'audience_label',
    'published_at',
])]
class WorkflowMessage extends Model
{
    protected $table = 'workflow_messages';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'week_iso' => 'date:Y-m-d',
            'from_user_id' => 'integer',
            'published_at' => 'datetime',
        ];
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'from_user_id');
    }

    public function recipients(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'workflow_message_recipient', 'message_id', 'user_id')
            ->withPivot('read_at');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(WorkflowReply::class, 'message_id');
    }
}
