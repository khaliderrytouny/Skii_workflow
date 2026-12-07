<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'client_id',
    'code',
    'title',
    'client_name',
    'service',
    'team',
    'deadline',
    'progress',
    'budget',
    'status',
    'description',
])]
class CrmProject extends Model
{
    /** @var list<string> */
    public const STATUSES = ['active', 'pending', 'late', 'done'];

    protected $table = 'crm_projects';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
            'team' => 'array',
            'progress' => 'integer',
            'budget' => 'float',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }
}
