<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'initials',
    'name',
    'role',
    'department',
    'color',
    'stat_label',
    'stat_value',
    'email',
    'contract_type',
])]
class CrmMember extends Model
{
    /** @var list<string> */
    public const CONTRACT_TYPES = ['CDI', 'Freelance'];

    protected $table = 'crm_members';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
