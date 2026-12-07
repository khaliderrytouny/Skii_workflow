<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'client_id',
    'company',
    'value',
    'stage',
    'service',
    'days_in_stage',
    'owner',
    'probability',
    'contact',
    'notes',
])]
class CrmDeal extends Model
{
    /** @var array<string, int> Default win probability (%) per pipeline stage. */
    public const STAGE_PROBABILITIES = [
        'prospect' => 25,
        'qualifie' => 50,
        'proposition' => 70,
        'negociation' => 85,
        'gagne' => 100,
        'perdu' => 0,
    ];

    protected $table = 'crm_deals';

    /**
     * Attribute type casts matching Studio CRM JSON contract.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
            'value' => 'float',
            'days_in_stage' => 'integer',
            'probability' => 'integer',
        ];
    }

    /**
     * Optional link to the CRM client record.
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }

    /**
     * Filter deals by stage, owner, or search query across company, service, owner, and contact.
     */
    public function scopeFilter(Builder $query, ?string $stage, ?string $owner, ?string $search): Builder
    {
        if ($stage !== null && $stage !== '' && $stage !== 'all') {
            $query->where('stage', $stage);
        }

        if ($owner !== null && $owner !== '' && $owner !== 'all') {
            $query->where('owner', $owner);
        }

        if ($search !== null && trim($search) !== '') {
            $term = '%'.trim($search).'%';
            $query->where(function (Builder $sub) use ($term): void {
                $sub->where('company', 'like', $term)
                    ->orWhere('service', 'like', $term)
                    ->orWhere('owner', 'like', $term)
                    ->orWhere('contact', 'like', $term);
            });
        }

        return $query;
    }

    /**
     * Return the standard win probability percentage for a pipeline stage.
     */
    public static function defaultProbabilityForStage(string $stage): int
    {
        return self::STAGE_PROBABILITIES[$stage] ?? 25;
    }
}
