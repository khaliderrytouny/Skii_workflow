<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'client_id',
    'name',
    'client_name',
    'platform',
    'budget',
    'spent',
    'impressions',
    'clicks',
    'conversions',
    'roas',
    'status',
])]
class CrmCampaign extends Model
{
    /** @var list<string> */
    public const PLATFORMS = ['Meta', 'Google', 'LinkedIn'];

    /** @var list<string> */
    public const STATUSES = ['active', 'pending', 'paused'];

    protected $table = 'crm_campaigns';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
            'budget' => 'float',
            'spent' => 'float',
            'impressions' => 'integer',
            'clicks' => 'integer',
            'conversions' => 'integer',
            'roas' => 'float',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }
}
