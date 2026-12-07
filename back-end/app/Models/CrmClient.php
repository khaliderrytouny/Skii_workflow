<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name',
    'ice',
    'email',
    'phone',
    'sector',
    'services',
    'owner_name',
    'owner_initials',
    'owner_color',
    'monthly_revenue',
    'status',
    'loyalty',
    'city',
    'notes',
])]
class CrmClient extends Model
{
    /** @var list<string> */
    public const STATUSES = ['active', 'pending', 'paused', 'prospect'];

    protected $table = 'crm_clients';

    /**
     * Attribute type casts aligned with Studio CRM JSON responses.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'services' => 'array',
            'monthly_revenue' => 'float',
            'loyalty' => 'integer',
        ];
    }

    /**
     * Commercial pipeline deals linked to this client.
     */
    public function deals(): HasMany
    {
        return $this->hasMany(CrmDeal::class, 'client_id');
    }

    public function projects(): HasMany
    {
        return $this->hasMany(CrmProject::class, 'client_id');
    }

    public function kanbanTasks(): HasMany
    {
        return $this->hasMany(CrmKanbanTask::class, 'client_id');
    }

    public function quotes(): HasMany
    {
        return $this->hasMany(CrmQuote::class, 'client_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(CrmInvoice::class, 'client_id');
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(CrmCampaign::class, 'client_id');
    }

    /**
     * Filter clients by status, sector, and free-text query across core fields.
     */
    public function scopeFilter(Builder $query, ?string $status, ?string $sector, ?string $search): Builder
    {
        if ($status !== null && $status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($sector !== null && $sector !== '' && $sector !== 'all') {
            $query->where('sector', $sector);
        }

        if ($search !== null && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function (Builder $sub) use ($term): void {
                $sub->where('name', 'like', $term)
                    ->orWhere('ice', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('sector', 'like', $term)
                    ->orWhere('owner_name', 'like', $term);
            });
        }

        return $query;
    }

    /**
     * Derive up to 3 uppercase initials from an owner's full name.
     */
    public static function deriveInitials(string $ownerName): string
    {
        $words = preg_split('/\s+/u', trim($ownerName), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $initials = '';

        foreach (array_slice($words, 0, 3) as $word) {
            $initials .= mb_strtoupper(mb_substr($word, 0, 1));
        }

        return $initials !== '' ? $initials : 'SK';
    }
}
