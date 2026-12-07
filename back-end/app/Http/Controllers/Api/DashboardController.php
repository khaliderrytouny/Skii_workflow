<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AgencySetting;
use App\Models\CrmActivity;
use App\Models\CrmCampaign;
use App\Models\CrmClient;
use App\Models\CrmDailyTask;
use App\Models\CrmDeal;
use App\Models\CrmInvoice;
use App\Models\CrmKanbanTask;
use App\Models\CrmMember;
use App\Models\CrmProject;
use App\Models\CrmQuote;
use App\Models\User;
use App\Models\WorkflowGoal;
use App\Models\WorkflowMessage;
use App\Models\WorkflowPrivateMessage;
use App\Models\WorkflowRemark;
use App\Models\WorkflowResource;
use App\Models\WorkflowSpace;
use App\Models\WorkflowTask;
use App\Models\WorkflowTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Unified CRM dashboard KPIs, activity stream, daily tasks, and revenue summary.
     */
    public function index(): JsonResponse
    {
        $activeClients = CrmClient::query()->where('status', 'active')->count();
        $totalClients = CrmClient::query()->count();
        $monthlyRecurringRevenue = (float) CrmClient::query()
            ->where('status', 'active')
            ->sum('monthly_revenue');

        $openPipelineValue = (float) CrmDeal::query()
            ->whereNotIn('stage', ['gagne', 'perdu'])
            ->sum('value');

        $projectsActive = CrmProject::query()->where('status', 'active')->count();
        $projectsLate = CrmProject::query()->where('status', 'late')->count();

        $paidInvoicesTtc = (float) CrmInvoice::query()
            ->where('status', 'paid')
            ->selectRaw('COALESCE(SUM(amount_ht * (1 + tva_rate / 100)), 0) as total')
            ->value('total');

        $lateInvoicesCount = CrmInvoice::query()->where('status', 'late')->count();
        $pendingQuotesCount = CrmQuote::query()->where('status', 'pending')->count();
        $activeCampaignsCount = CrmCampaign::query()->where('status', 'active')->count();

        return response()->json([
            'data' => [
                'kpis' => [
                    'active_clients' => $activeClients,
                    'total_clients' => $totalClients,
                    'monthly_recurring_revenue' => round($monthlyRecurringRevenue, 2),
                    'open_pipeline_value' => round($openPipelineValue, 2),
                    'projects_active' => $projectsActive,
                    'projects_late' => $projectsLate,
                    'paid_invoices_ttc' => round($paidInvoicesTtc, 2),
                    'late_invoices_count' => $lateInvoicesCount,
                    'pending_quotes_count' => $pendingQuotesCount,
                    'active_campaigns_count' => $activeCampaignsCount,
                ],
                'daily_tasks' => CrmDailyTask::query()->orderBy('done')->orderByDesc('id')->limit(10)->get(),
                'recent_activities' => CrmActivity::query()->orderByDesc('id')->limit(10)->get(),
                'settings' => AgencySetting::current(),
            ],
        ]);
    }

    /**
     * Role-aware notifications matching AppContext logic.
     */
    public function notifications(Request $request): JsonResponse
    {
        $user = $request->user();
        $weekIso = (string) $request->query('week_iso', now()->startOfWeek()->toDateString());
        $list = [];

        $pendingValidations = WorkflowTask::query()
            ->where('week_iso', $weekIso)
            ->where('status', 'review')
            ->whereHas('user', function ($q) use ($user): void {
                if ($user->role === 'ceo') {
                    $q->where('dept', 'Développement');
                } elseif ($user->role === 'ro') {
                    $q->where(fn ($sub) => $sub->whereNull('dept')->orWhere('dept', '!=', 'Développement'));
                } else {
                    $q->whereRaw('1 = 0');
                }
            })
            ->count();

        if ($pendingValidations > 0) {
            $list[] = [
                'id' => 'notif-validations',
                'title' => "{$pendingValidations} validation(s) en attente",
                'detail' => 'Actions soumises par les pôles cette semaine',
                'tone' => 'amber',
                'target_page' => 'wf-review',
            ];
        }

        if ($user->isManager()) {
            $lateInvoices = CrmInvoice::query()->where('status', 'late')->get(['number', 'client_name']);
            if ($lateInvoices->isNotEmpty()) {
                $list[] = [
                    'id' => 'notif-invoices',
                    'title' => $lateInvoices->count().' facture(s) en retard',
                    'detail' => $lateInvoices->map(fn ($i) => "{$i->number} · {$i->client_name}")->implode(', '),
                    'tone' => 'red',
                    'target_page' => 'crm-facturation',
                ];
            }

            $lateProjects = CrmProject::query()->where('status', 'late')->pluck('title');
            if ($lateProjects->isNotEmpty()) {
                $list[] = [
                    'id' => 'notif-projects',
                    'title' => $lateProjects->count().' projet(s) hors délai',
                    'detail' => $lateProjects->implode(', '),
                    'tone' => 'red',
                    'target_page' => 'crm-projets',
                ];
            }

            $pendingQuotes = CrmQuote::query()->where('status', 'pending')->count();
            if ($pendingQuotes > 0) {
                $list[] = [
                    'id' => 'notif-quotes',
                    'title' => "{$pendingQuotes} devis en attente de signature",
                    'detail' => 'Relance commerciale recommandée',
                    'tone' => 'blue',
                    'target_page' => 'crm-devis',
                ];
            }
        } else {
            $correctionCount = WorkflowTask::query()
                ->where('week_iso', $weekIso)
                ->where('user_id', $user->id)
                ->where('status', 'correction')
                ->count();

            if ($correctionCount > 0) {
                $list[] = [
                    'id' => 'notif-corrections',
                    'title' => "{$correctionCount} action(s) à corriger",
                    'detail' => 'Consultez les retours de validation',
                    'tone' => 'amber',
                    'target_page' => 'wf-tasks',
                ];
            }
        }

        return response()->json(['data' => $list]);
    }

    /**
     * Full JSON snapshot backup of Workflow + CRM tables for managers.
     */
    public function exportBackup(): JsonResponse
    {
        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'workflow' => [
                'users' => User::query()->orderBy('id')->get(),
                'spaces' => WorkflowSpace::query()->with('members:id')->orderBy('id')->get(),
                'goals' => WorkflowGoal::query()->orderByDesc('week_iso')->get(),
                'templates' => WorkflowTemplate::query()->with('spaces:id')->orderBy('id')->get(),
                'tasks' => WorkflowTask::query()->with('spaces:id')->orderBy('id')->get(),
                'messages' => WorkflowMessage::query()->with(['recipients:id', 'replies'])->orderBy('id')->get(),
                'private_messages' => WorkflowPrivateMessage::query()->orderBy('id')->get(),
                'resources' => WorkflowResource::query()->orderBy('id')->get(),
                'remarks' => WorkflowRemark::query()->orderBy('id')->get(),
            ],
            'crm' => [
                'clients' => CrmClient::query()->orderBy('id')->get(),
                'deals' => CrmDeal::query()->orderBy('id')->get(),
                'projects' => CrmProject::query()->orderBy('id')->get(),
                'kanban_tasks' => CrmKanbanTask::query()->orderBy('id')->get(),
                'daily_tasks' => CrmDailyTask::query()->orderBy('id')->get(),
                'quotes' => CrmQuote::query()->orderBy('id')->get(),
                'invoices' => CrmInvoice::query()->orderBy('id')->get(),
                'campaigns' => CrmCampaign::query()->orderBy('id')->get(),
                'team_members' => CrmMember::query()->orderBy('id')->get(),
                'activities' => CrmActivity::query()->orderByDesc('id')->get(),
                'settings' => AgencySetting::current(),
            ],
        ]);
    }
}
