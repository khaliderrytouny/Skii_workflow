<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'client_id',
    'number',
    'client_name',
    'services',
    'amount',
    'created_label',
    'valid_until',
    'status',
    'debut_pdf_name',
    'debut_pdf_path',
    'debut_pdf_size',
    'debut_pdf_uploaded_at',
])]
class CrmQuote extends Model
{
    /** @var list<string> */
    public const STATUSES = ['pending', 'accepted', 'expired'];

    protected $table = 'crm_quotes';

    /** @var list<string> */
    protected $appends = ['debut_pdf_url'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_id' => 'integer',
            'services' => 'array',
            'amount' => 'float',
            'debut_pdf_size' => 'integer',
            'debut_pdf_uploaded_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(CrmClient::class, 'client_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(CrmInvoice::class, 'quote_id');
    }

    /**
     * Expose a clean download URL whenever a Début PDF document is attached.
     */
    protected function debutPdfUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => $this->debut_pdf_path ? '/api/quotes/'.$this->id.'/debut-pdf' : null
        );
    }
}
