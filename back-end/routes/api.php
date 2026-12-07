<?php

use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\AgencySettingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\DailyTaskController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DealController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\KanbanTaskController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\QuoteController;
use App\Http\Controllers\Api\TeamMemberController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\WorkflowGoalController;
use App\Http\Controllers\Api\WorkflowMessageController;
use App\Http\Controllers\Api\WorkflowPrivateMessageController;
use App\Http\Controllers\Api\WorkflowRemarkController;
use App\Http\Controllers\Api\WorkflowResourceController;
use App\Http\Controllers\Api\WorkflowSpaceController;
use App\Http\Controllers\Api\WorkflowTaskController;
use App\Http\Controllers\Api\WorkflowTemplateController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Authentication Endpoints
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function (): void {
    Route::get('status', [AuthController::class, 'status'])->name('auth.status');
    Route::post('setup-ceo', [AuthController::class, 'setupCeo'])->name('auth.setup-ceo');
    Route::post('login', [AuthController::class, 'login'])->name('auth.login');
});

/*
|--------------------------------------------------------------------------
| Authenticated Endpoints (Sanctum + Active User Role Check)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth:sanctum', 'role:ceo,ro,team'])->group(function (): void {
    // Session & Self-Service Password
    Route::prefix('auth')->group(function (): void {
        Route::get('me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::patch('password', [AuthController::class, 'changePassword'])->name('auth.password');
    });

    // Role-Aware Notifications
    Route::get('notifications', [DashboardController::class, 'notifications'])->name('notifications.index');

    // Workflow V2.2 Shared Read & Thread Endpoints
    Route::prefix('workflow')->group(function (): void {
        Route::get('spaces', [WorkflowSpaceController::class, 'index'])->name('workflow.spaces.index');
        Route::get('spaces/{space}', [WorkflowSpaceController::class, 'show'])->name('workflow.spaces.show');
        Route::get('goals', [WorkflowGoalController::class, 'index'])->name('workflow.goals.index');
        Route::get('tasks', [WorkflowTaskController::class, 'index'])->name('workflow.tasks.index');
        Route::get('messages', [WorkflowMessageController::class, 'index'])->name('workflow.messages.index');
        Route::patch('messages/{message}/read', [WorkflowMessageController::class, 'markRead'])->name('workflow.messages.read');
        Route::get('private-messages', [WorkflowPrivateMessageController::class, 'index'])->name('workflow.private-messages.index');
        Route::post('private-messages', [WorkflowPrivateMessageController::class, 'store'])->name('workflow.private-messages.store');
        Route::get('resources', [WorkflowResourceController::class, 'index'])->name('workflow.resources.index');
        Route::get('remarks', [WorkflowRemarkController::class, 'index'])->name('workflow.remarks.index');
    });

    // Collaborator-Only Actions
    Route::middleware('role:team')->prefix('workflow')->group(function (): void {
        Route::patch('tasks/{task}/submit', [WorkflowTaskController::class, 'submit'])->name('workflow.tasks.submit');
        Route::post('messages/{message}/reply', [WorkflowMessageController::class, 'reply'])->name('workflow.messages.reply');
        Route::put('remarks', [WorkflowRemarkController::class, 'upsert'])->name('workflow.remarks.upsert');
    });

    // Manager-Only Endpoints (CEO & Responsable des Opérations)
    Route::middleware('role:ceo,ro')->group(function (): void {
        // User Management
        Route::patch('users/{user}/password', [UserController::class, 'resetPassword'])->name('users.reset-password');
        Route::apiResource('users', UserController::class)->except(['destroy']);

        // Workflow Administration & Task Validation
        Route::prefix('workflow')->group(function (): void {
            Route::post('spaces', [WorkflowSpaceController::class, 'store'])->name('workflow.spaces.store');
            Route::match(['put', 'patch'], 'spaces/{space}', [WorkflowSpaceController::class, 'update'])->name('workflow.spaces.update');
            Route::delete('spaces/{space}', [WorkflowSpaceController::class, 'destroy'])->name('workflow.spaces.destroy');

            Route::put('goals', [WorkflowGoalController::class, 'upsert'])->name('workflow.goals.upsert');

            Route::get('templates', [WorkflowTemplateController::class, 'index'])->name('workflow.templates.index');
            Route::post('templates', [WorkflowTemplateController::class, 'store'])->name('workflow.templates.store');
            Route::patch('templates/{template}/disable', [WorkflowTemplateController::class, 'disable'])->name('workflow.templates.disable');
            Route::post('templates/generate-weekly', [WorkflowTemplateController::class, 'generateWeekly'])->name('workflow.templates.generate-weekly');

            Route::post('tasks', [WorkflowTaskController::class, 'store'])->name('workflow.tasks.store');
            Route::patch('tasks/{task}/spaces', [WorkflowTaskController::class, 'updateSpaces'])->name('workflow.tasks.spaces');
            Route::patch('tasks/{task}/validate', [WorkflowTaskController::class, 'validateTask'])->name('workflow.tasks.validate');
            Route::delete('tasks/{task}', [WorkflowTaskController::class, 'destroy'])->name('workflow.tasks.destroy');

            Route::post('messages', [WorkflowMessageController::class, 'store'])->name('workflow.messages.store');

            Route::post('resources', [WorkflowResourceController::class, 'store'])->name('workflow.resources.store');
            Route::patch('resources/{resource}/disable', [WorkflowResourceController::class, 'disable'])->name('workflow.resources.disable');
        });

        // Studio CRM Endpoints (Blocked for 'team' role)
        Route::get('crm/dashboard', [DashboardController::class, 'index'])->name('crm.dashboard');
        Route::get('backup/export', [DashboardController::class, 'exportBackup'])->name('backup.export');

        Route::apiResource('clients', ClientController::class);

        Route::patch('deals/{deal}/stage', [DealController::class, 'moveStage'])->name('deals.move-stage');
        Route::apiResource('deals', DealController::class);

        Route::apiResource('projects', ProjectController::class);

        Route::patch('kanban-tasks/{kanbanTask}/column', [KanbanTaskController::class, 'moveColumn'])->name('kanban-tasks.move-column');
        Route::apiResource('kanban-tasks', KanbanTaskController::class);

        Route::patch('daily-tasks/{dailyTask}/toggle', [DailyTaskController::class, 'toggle'])->name('daily-tasks.toggle');
        Route::apiResource('daily-tasks', DailyTaskController::class)->except(['show']);

        Route::patch('quotes/{quote}/status', [QuoteController::class, 'updateStatus'])->name('quotes.status');
        Route::post('quotes/{quote}/debut-pdf', [QuoteController::class, 'uploadPdf'])->name('quotes.pdf.upload');
        Route::get('quotes/{quote}/debut-pdf', [QuoteController::class, 'downloadPdf'])->name('quotes.pdf.download');
        Route::delete('quotes/{quote}/debut-pdf', [QuoteController::class, 'deletePdf'])->name('quotes.pdf.delete');
        Route::post('quotes/{quote}/convert', [QuoteController::class, 'convertToInvoice'])->name('quotes.convert');
        Route::apiResource('quotes', QuoteController::class);

        Route::patch('invoices/{invoice}/status', [InvoiceController::class, 'updateStatus'])->name('invoices.status');
        Route::apiResource('invoices', InvoiceController::class);

        Route::patch('campaigns/{campaign}/toggle', [CampaignController::class, 'toggleStatus'])->name('campaigns.toggle');
        Route::apiResource('campaigns', CampaignController::class);

        Route::apiResource('members', TeamMemberController::class);

        Route::get('activities', [ActivityController::class, 'index'])->name('activities.index');

        Route::get('settings', [AgencySettingController::class, 'show'])->name('settings.show');
        Route::match(['put', 'patch'], 'settings', [AgencySettingController::class, 'update'])->name('settings.update');
    });
});
