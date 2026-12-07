<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Studio CRM domain.
     */
    public function up(): void
    {
        // Clients (avec ICE obligatoire et numérique)
        Schema::create('crm_clients', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('ice', 30)->index(); // Numéro ICE obligatoire (digits only)
            $table->string('email', 191)->index();
            $table->string('phone', 50)->nullable();
            $table->string('sector', 100)->index();
            $table->json('services');
            $table->string('owner_name', 120);
            $table->string('owner_initials', 5);
            $table->string('owner_color', 20)->default('#1d4ed8');
            $table->decimal('monthly_revenue', 12, 2)->default(0);
            $table->enum('status', ['active', 'pending', 'paused', 'prospect'])
                ->default('active')
                ->index();
            $table->unsignedTinyInteger('loyalty')->default(5);
            $table->string('city', 100)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // Opportunités commerciales (Pipeline CRM Kanban)
        Schema::create('crm_deals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->string('company');
            $table->decimal('value', 12, 2)->default(0);
            $table->enum('stage', ['prospect', 'qualifie', 'proposition', 'negociation', 'gagne', 'perdu'])
                ->default('prospect')
                ->index();
            $table->string('service', 100);
            $table->unsignedInteger('days_in_stage')->default(0);
            $table->string('owner', 120);
            $table->unsignedTinyInteger('probability')->default(25);
            $table->string('contact', 120)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // Projets clients CRM
        Schema::create('crm_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->string('code', 30)->unique();
            $table->string('title');
            $table->string('client_name');
            $table->string('service', 100);
            $table->json('team'); // [{initials, color, name}]
            $table->string('deadline', 80)->nullable();
            $table->unsignedTinyInteger('progress')->default(0);
            $table->decimal('budget', 12, 2)->default(0);
            $table->enum('status', ['active', 'pending', 'late', 'done'])
                ->default('active')
                ->index();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // Tâches Kanban CRM (4 colonnes)
        Schema::create('crm_kanban_tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->string('title');
            $table->string('client_name');
            $table->string('service', 100);
            $table->enum('priority', ['high', 'med', 'low'])->default('med');
            $table->enum('column_name', ['todo', 'doing', 'review', 'done'])
                ->default('todo')
                ->index();
            $table->string('assignee', 120);
            $table->string('due_date', 50)->nullable();
            $table->timestamps();
        });

        // Tâches du jour (Dashboard)
        Schema::create('crm_daily_tasks', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('assignee', 120);
            $table->string('scheduled_time', 20);
            $table->enum('priority', ['high', 'med', 'low'])->default('med');
            $table->boolean('done')->default(false)->index();
            $table->date('task_date')->nullable()->index();
            $table->timestamps();
        });

        // Devis & Contrats (avec champ Début PDF)
        Schema::create('crm_quotes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->string('number', 30)->unique();
            $table->string('client_name');
            $table->json('services');
            $table->decimal('amount', 12, 2);
            $table->string('created_label', 50);
            $table->string('valid_until', 50);
            $table->enum('status', ['pending', 'accepted', 'expired'])
                ->default('pending')
                ->index();
            // Pièce jointe PDF de la colonne Début
            $table->string('debut_pdf_name')->nullable();
            $table->string('debut_pdf_path')->nullable();
            $table->unsignedInteger('debut_pdf_size')->nullable();
            $table->timestamp('debut_pdf_uploaded_at')->nullable();
            $table->timestamps();
        });

        // Facturation (liée au client et optionnellement au devis source)
        Schema::create('crm_invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->foreignId('quote_id')->nullable()->constrained('crm_quotes')->nullOnDelete();
            $table->string('number', 30)->unique();
            $table->string('client_name');
            $table->json('services');
            $table->decimal('amount_ht', 12, 2);
            $table->decimal('tva_rate', 5, 2)->default(20.00);
            $table->string('issue_date', 50);
            $table->string('due_date', 50);
            $table->enum('status', ['paid', 'pending', 'late'])
                ->default('pending')
                ->index();
            $table->timestamps();
        });

        // Campagnes Marketing
        Schema::create('crm_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->nullable()->constrained('crm_clients')->nullOnDelete();
            $table->string('name');
            $table->string('client_name');
            $table->enum('platform', ['Meta', 'Google', 'LinkedIn'])->index();
            $table->decimal('budget', 12, 2)->default(0);
            $table->decimal('spent', 12, 2)->default(0);
            $table->unsignedBigInteger('impressions')->default(0);
            $table->unsignedBigInteger('clicks')->default(0);
            $table->unsignedInteger('conversions')->default(0);
            $table->decimal('roas', 6, 2)->default(0);
            $table->enum('status', ['active', 'pending', 'paused'])
                ->default('active')
                ->index();
            $table->timestamps();
        });

        // Équipe & Ressources Humaines (CRM Directory)
        Schema::create('crm_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('initials', 5);
            $table->string('name');
            $table->string('role', 120);
            $table->string('department', 100);
            $table->string('color', 20)->default('#1d4ed8');
            $table->string('stat_label', 60)->default('Projets');
            $table->string('stat_value', 40)->default('0');
            $table->string('email', 191);
            $table->enum('contract_type', ['CDI', 'Freelance'])->default('CDI');
            $table->timestamps();
        });

        // Fil d'activité récente
        Schema::create('crm_activities', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('detail');
            $table->string('time_label', 60);
            $table->enum('tone', ['green', 'blue', 'amber', 'purple'])->default('blue');
            $table->enum('icon', ['payment', 'quote', 'campaign', 'prospect', 'project'])->default('project');
            $table->timestamps();
        });

        // Paramètres de l'agence & notifications
        Schema::create('agency_settings', function (Blueprint $table) {
            $table->id();
            $table->string('agency_name')->default('Skaii Service');
            $table->string('email', 191);
            $table->string('phone', 50);
            $table->string('address');
            $table->string('ice', 40);
            $table->enum('currency', ['MAD', 'EUR', 'USD'])->default('MAD');
            $table->decimal('tva_rate', 5, 2)->default(20.00);
            $table->string('invoice_prefix', 20)->default('INV-');
            $table->string('quote_prefix', 20)->default('DEV-');
            $table->unsignedInteger('payment_delay_days')->default(15);
            $table->string('rib', 80);
            $table->text('legal_mentions');
            $table->boolean('notify_new_client')->default(true);
            $table->boolean('notify_payment_received')->default(true);
            $table->boolean('notify_overdue_invoice')->default(true);
            $table->boolean('notify_weekly_report')->default(false);
            $table->boolean('two_factor_enabled')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations in exact dependency order.
     */
    public function down(): void
    {
        Schema::dropIfExists('agency_settings');
        Schema::dropIfExists('crm_activities');
        Schema::dropIfExists('crm_members');
        Schema::dropIfExists('crm_campaigns');
        Schema::dropIfExists('crm_invoices');
        Schema::dropIfExists('crm_quotes');
        Schema::dropIfExists('crm_daily_tasks');
        Schema::dropIfExists('crm_kanban_tasks');
        Schema::dropIfExists('crm_projects');
        Schema::dropIfExists('crm_deals');
        Schema::dropIfExists('crm_clients');
    }
};
