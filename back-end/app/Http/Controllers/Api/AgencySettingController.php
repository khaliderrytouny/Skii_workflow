<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AgencySetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AgencySettingController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json(['data' => AgencySetting::current()]);
    }

    public function update(Request $request): JsonResponse
    {
        $this->normalizeAliases($request);

        $validated = $request->validate([
            'agency_name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:191'],
            'phone' => ['sometimes', 'required', 'string', 'max:50'],
            'address' => ['sometimes', 'required', 'string', 'max:255'],
            'ice' => ['sometimes', 'required', 'string', 'max:40'],
            'currency' => ['sometimes', 'required', Rule::in(AgencySetting::CURRENCIES)],
            'tva_rate' => ['sometimes', 'required', 'numeric', 'min:0', 'max:100'],
            'invoice_prefix' => ['sometimes', 'required', 'string', 'max:20'],
            'quote_prefix' => ['sometimes', 'required', 'string', 'max:20'],
            'payment_delay_days' => ['sometimes', 'required', 'integer', 'min:1', 'max:365'],
            'rib' => ['sometimes', 'required', 'string', 'max:80'],
            'legal_mentions' => ['sometimes', 'required', 'string'],
            'notify_new_client' => ['sometimes', 'boolean'],
            'notify_payment_received' => ['sometimes', 'boolean'],
            'notify_overdue_invoice' => ['sometimes', 'boolean'],
            'notify_weekly_report' => ['sometimes', 'boolean'],
            'two_factor_enabled' => ['sometimes', 'boolean'],
        ]);

        $settings = AgencySetting::query()->first();

        if ($settings === null) {
            $defaults = AgencySetting::current()->getAttributes();
            $settings = AgencySetting::query()->create(array_merge($defaults, $validated));
        } else {
            $settings->update($validated);
        }

        return response()->json([
            'message' => 'Paramètres de la plateforme sauvegardés.',
            'data' => $settings->fresh(),
        ]);
    }

    private function normalizeAliases(Request $request): void
    {
        $aliases = [
            'agencyName' => 'agency_name',
            'tvaRate' => 'tva_rate',
            'invoicePrefix' => 'invoice_prefix',
            'quotePrefix' => 'quote_prefix',
            'paymentDelayDays' => 'payment_delay_days',
            'legalMentions' => 'legal_mentions',
            'twoFactorEnabled' => 'two_factor_enabled',
        ];

        $normalized = [];
        foreach ($aliases as $from => $to) {
            if (! $request->has($to) && $request->has($from)) {
                $normalized[$to] = $request->input($from);
            }
        }

        $notifs = $request->input('notifications');
        if (is_array($notifs)) {
            $map = [
                'newClient' => 'notify_new_client',
                'paymentReceived' => 'notify_payment_received',
                'overdueInvoice' => 'notify_overdue_invoice',
                'weeklyReport' => 'notify_weekly_report',
            ];
            foreach ($map as $from => $to) {
                if (! $request->has($to) && array_key_exists($from, $notifs)) {
                    $normalized[$to] = (bool) $notifs[$from];
                }
            }
        }

        if ($normalized !== []) {
            $request->merge($normalized);
        }
    }
}
