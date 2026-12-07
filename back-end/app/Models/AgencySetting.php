<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'agency_name',
    'email',
    'phone',
    'address',
    'ice',
    'currency',
    'tva_rate',
    'invoice_prefix',
    'quote_prefix',
    'payment_delay_days',
    'rib',
    'legal_mentions',
    'notify_new_client',
    'notify_payment_received',
    'notify_overdue_invoice',
    'notify_weekly_report',
    'two_factor_enabled',
])]
class AgencySetting extends Model
{
    /** @var list<string> */
    public const CURRENCIES = ['MAD', 'EUR', 'USD'];

    protected $table = 'agency_settings';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tva_rate' => 'float',
            'payment_delay_days' => 'integer',
            'notify_new_client' => 'boolean',
            'notify_payment_received' => 'boolean',
            'notify_overdue_invoice' => 'boolean',
            'notify_weekly_report' => 'boolean',
            'two_factor_enabled' => 'boolean',
        ];
    }

    /**
     * Return the singleton agency configuration row or fallback defaults.
     */
    public static function current(): self
    {
        return self::query()->first() ?? new self([
            'agency_name' => 'Skaii Service',
            'email' => 'contact@skaii.service',
            'phone' => '+212 522 48 90 12',
            'address' => 'Bd d’Anfa, Casablanca, Maroc',
            'ice' => '002849102000048',
            'currency' => 'MAD',
            'tva_rate' => 20.0,
            'invoice_prefix' => 'INV-',
            'quote_prefix' => 'DEV-',
            'payment_delay_days' => 15,
            'rib' => '007 780 0004921000304821 94',
            'legal_mentions' => 'Skaii Service SARL',
            'notify_new_client' => true,
            'notify_payment_received' => true,
            'notify_overdue_invoice' => true,
            'notify_weekly_report' => false,
            'two_factor_enabled' => false,
        ]);
    }
}
