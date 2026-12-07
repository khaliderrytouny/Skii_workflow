<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'client_id',
    'quote_id',
    'number',
    'client_name',
    'services',
    'amount_ht',
    'tva_rate',
    'issue_date',
    'due_date',
    'status',
])]
class CrmInvoice extends Model
{
    /** @var list<string> */
    public const STATUSES = ['paid', 'pending', 'late'];

    protected $table = 'crm_invoices';

    /** @var list<string> */
    protected $appends = ['amount_ttc'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
            'quote_id' => 'integer',
            'services' => 'array',
            'amount_ht' => 'float',
            'tva_rate' => 'float',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }

    public function quote(): BelongsTo
    {
        return $this->belongsTo(CrmQuote::class, 'quote_id');
    }

    /**
     * Compute amount including VAT (TTC) dynamically from amount_ht and tva_rate.
     */
    protected function amountTtc(): Attribute
    {
        return Attribute::get(
            fn (): float => round($this->amount_ht * (1 + $this->tva_rate / 100), 2)
        );
    }
}
