<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CrmSeeder extends Seeder
{
    /**
     * Seed the Studio CRM tables with exact initial frontend dataset and relational foreign keys.
     */
    public function run(): void
    {
        $now = now();

        $clientIds = $this->seedClients($now);
        $this->seedDeals($clientIds, $now);
        $this->seedProjects($clientIds, $now);
        $this->seedKanbanTasks($clientIds, $now);
        $this->seedDailyTasks($now);
        $quoteIds = $this->seedQuotes($clientIds, $now);
        $this->seedInvoices($clientIds, $quoteIds, $now);
        $this->seedCampaigns($clientIds, $now);
        $this->seedMembers($now);
        $this->seedActivities($now);
        $this->seedAgencySettings($now);
    }

    /**
     * Seed CRM clients (using numeric ICE strings) and return a [name => id] map.
     *
     * @return array<string, int>
     */
    private function seedClients(\DateTimeInterface $now): array
    {
        $clients = [
            [
                'name' => 'Marrakech Luxe Hotels',
                'ice' => '001584920000048',
                'email' => 'contact@luxehotels.ma',
                'phone' => '+212 524 43 88 10',
                'sector' => 'Hôtellerie',
                'services' => ['SEO', 'Ads'],
                'owner_name' => 'Yasmine Benali',
                'owner_initials' => 'YB',
                'owner_color' => '#1d4ed8',
                'monthly_revenue' => 24000,
                'status' => 'active',
                'loyalty' => 5,
                'city' => 'Marrakech',
                'notes' => 'Compte prioritaire saison haute. Validation créas chaque mardi.',
            ],
            [
                'name' => 'Atlas Pharma SARL',
                'ice' => '001928374000012',
                'email' => 'admin@atlaspharma.ma',
                'phone' => '+212 522 98 14 22',
                'sector' => 'Santé',
                'services' => ['Social', 'Content'],
                'owner_name' => 'Mohamed Alami',
                'owner_initials' => 'MA',
                'owner_color' => '#147a4b',
                'monthly_revenue' => 18500,
                'status' => 'active',
                'loyalty' => 4,
                'city' => 'Casablanca',
                'notes' => 'Campagne parapharmacie Q2 lancée. Newsletter mensuelle validée.',
            ],
            [
                'name' => 'CasaImmo Pro',
                'ice' => '002341908000067',
                'email' => 'info@casaimmo.ma',
                'phone' => '+212 522 36 70 45',
                'sector' => 'Immobilier',
                'services' => ['Web', 'SEO'],
                'owner_name' => 'Karim Barradi',
                'owner_initials' => 'KB',
                'owner_color' => '#6d28d9',
                'monthly_revenue' => 32000,
                'status' => 'pending',
                'loyalty' => 5,
                'city' => 'Casablanca',
                'notes' => 'Refonte portail immobilier Anfa + migration SEO technique.',
            ],
            [
                'name' => 'NovaTech Solutions',
                'ice' => '002756412000091',
                'email' => 'hello@novatech.ma',
                'phone' => '+212 537 71 29 00',
                'sector' => 'Tech/SaaS',
                'services' => ['Google Ads'],
                'owner_name' => 'Sara Amrani',
                'owner_initials' => 'SA',
                'owner_color' => '#b45309',
                'monthly_revenue' => 14000,
                'status' => 'active',
                'loyalty' => 3,
                'city' => 'Rabat',
                'notes' => 'Acquisition B2B SaaS — objectif CPL < 95 MAD.',
            ],
            [
                'name' => 'Océan Travel Agency',
                'ice' => '001673829000034',
                'email' => 'contact@oceantravel.ma',
                'phone' => '+212 528 84 12 60',
                'sector' => 'Hôtellerie',
                'services' => ['Social', 'Vidéo'],
                'owner_name' => 'Amine Haddad',
                'owner_initials' => 'AH',
                'owner_color' => '#0e7490',
                'monthly_revenue' => 21000,
                'status' => 'active',
                'loyalty' => 5,
                'city' => 'Agadir',
                'notes' => 'Série de Reels destination été + refonte site vitrine livrée.',
            ],
            [
                'name' => 'BioNature Cosmetics',
                'ice' => '002498113000055',
                'email' => 'admin@bionature.ma',
                'phone' => '+212 522 54 31 89',
                'sector' => 'E-Commerce',
                'services' => ['Branding', 'Social'],
                'owner_name' => 'Leila Fassi',
                'owner_initials' => 'LF',
                'owner_color' => '#147a4b',
                'monthly_revenue' => 16800,
                'status' => 'active',
                'loyalty' => 4,
                'city' => 'Casablanca',
                'notes' => 'Packaging gamme Argan Bio + calendrier éditorial Instagram.',
            ],
            [
                'name' => 'AutoGarage Prestige',
                'ice' => '001442098000023',
                'email' => 'contact@autogp.ma',
                'phone' => '+212 522 25 60 11',
                'sector' => 'Automobile',
                'services' => ['Ads', 'Web'],
                'owner_name' => 'Rachid Daoudi',
                'owner_initials' => 'RD',
                'owner_color' => '#b45309',
                'monthly_revenue' => 28500,
                'status' => 'active',
                'loyalty' => 5,
                'city' => 'Casablanca',
                'notes' => 'Tunnel de prise de RDV atelier premium.',
            ],
            [
                'name' => 'Jardin Bio SARL',
                'ice' => '003109452000079',
                'email' => 'direction@jardinbio.ma',
                'phone' => '+212 539 32 45 77',
                'sector' => 'E-Commerce',
                'services' => ['Branding', 'Social'],
                'owner_name' => 'Yasmine Benali',
                'owner_initials' => 'YB',
                'owner_color' => '#1d4ed8',
                'monthly_revenue' => 12000,
                'status' => 'prospect',
                'loyalty' => 4,
                'city' => 'Tanger',
                'notes' => 'En discussion sur pack lancement e-shop.',
            ],
            [
                'name' => 'Clinique Santé Plus',
                'ice' => '001205678000018',
                'email' => 'contact@santeplus.ma',
                'phone' => '+212 522 94 11 08',
                'sector' => 'Santé',
                'services' => ['SEO', 'Ads', 'Web'],
                'owner_name' => 'Yasmine Benali',
                'owner_initials' => 'YB',
                'owner_color' => '#1d4ed8',
                'monthly_revenue' => 35000,
                'status' => 'paused',
                'loyalty' => 4,
                'city' => 'Casablanca',
                'notes' => 'Pause estivale temporaire sur Google Ads — reprise prévue.',
            ],
        ];

        $ids = [];

        foreach ($clients as $client) {
            DB::table('crm_clients')->updateOrInsert(
                ['ice' => $client['ice']],
                [
                    'name' => $client['name'],
                    'email' => $client['email'],
                    'phone' => $client['phone'],
                    'sector' => $client['sector'],
                    'services' => json_encode($client['services'], JSON_UNESCAPED_UNICODE),
                    'owner_name' => $client['owner_name'],
                    'owner_initials' => $client['owner_initials'],
                    'owner_color' => $client['owner_color'],
                    'monthly_revenue' => $client['monthly_revenue'],
                    'status' => $client['status'],
                    'loyalty' => $client['loyalty'],
                    'city' => $client['city'],
                    'notes' => $client['notes'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );

            $ids[$client['name']] = (int) DB::table('crm_clients')
                ->where('ice', $client['ice'])
                ->value('id');
        }

        return $ids;
    }

    /**
     * Seed CRM pipeline deals.
     *
     * @param  array<string, int>  $clientIds
     */
    private function seedDeals(array $clientIds, \DateTimeInterface $now): void
    {
        $deals = [
            [
                'company' => 'Jardin Bio SARL',
                'value' => 28000,
                'stage' => 'prospect',
                'service' => 'Social Media',
                'days_in_stage' => 3,
                'owner' => 'Yasmine Benali',
                'probability' => 25,
                'contact' => 'Salma Berrada',
                'notes' => 'Demande de pack mensuel Social + shooting produits.',
            ],
            [
                'company' => 'Casablanca Events',
                'value' => 15000,
                'stage' => 'prospect',
                'service' => 'Content',
                'days_in_stage' => 7,
                'owner' => 'Mohamed Alami',
                'probability' => 20,
                'contact' => 'Hicham Tazi',
                'notes' => 'Couverture éditoriale salons B2B.',
            ],
            [
                'company' => 'SportZone Maroc',
                'value' => 42000,
                'stage' => 'prospect',
                'service' => 'Web Dev',
                'days_in_stage' => 5,
                'owner' => 'Karim Barradi',
                'probability' => 30,
                'contact' => 'Omar El Idrissi',
                'notes' => 'Refonte boutique Shopify + intégration CMI.',
            ],
            [
                'company' => 'FinTech Maghreb',
                'value' => 60000,
                'stage' => 'prospect',
                'service' => 'Google Ads',
                'days_in_stage' => 1,
                'owner' => 'Sara Amrani',
                'probability' => 30,
                'contact' => 'Nadia Chraibi',
                'notes' => 'Lead entrant LinkedIn, appel découverte demain.',
            ],
            [
                'company' => 'Riad Collection',
                'value' => 55000,
                'stage' => 'qualifie',
                'service' => 'SEO',
                'days_in_stage' => 10,
                'owner' => 'Mohamed Alami',
                'probability' => 50,
                'contact' => 'Claire Moreau',
                'notes' => 'SEO multilingue FR/EN pour 6 riads Marrakech.',
            ],
            [
                'company' => 'MedTech Casablanca',
                'value' => 80000,
                'stage' => 'qualifie',
                'service' => 'Ads',
                'days_in_stage' => 6,
                'owner' => 'Sara Amrani',
                'probability' => 55,
                'contact' => 'Dr. Mehdi Bennani',
                'notes' => 'Audit compte publicitaire présenté et validé.',
            ],
            [
                'company' => 'École Prestige',
                'value' => 22000,
                'stage' => 'qualifie',
                'service' => 'Email',
                'days_in_stage' => 14,
                'owner' => 'Yasmine Benali',
                'probability' => 45,
                'contact' => 'Kenza Lahlou',
                'notes' => 'Automatisation CRM admissions rentrée.',
            ],
            [
                'company' => 'AutoLuxe Maroc',
                'value' => 95000,
                'stage' => 'proposition',
                'service' => 'Vidéo',
                'days_in_stage' => 4,
                'owner' => 'Amine Haddad',
                'probability' => 70,
                'contact' => 'Youssef Kettani',
                'notes' => 'Devis DEV-0244 envoyé avec storyboard 4 films.',
            ],
            [
                'company' => 'Agro-Export Atlas',
                'value' => 38000,
                'stage' => 'proposition',
                'service' => 'Branding',
                'days_in_stage' => 8,
                'owner' => 'Leila Fassi',
                'probability' => 65,
                'contact' => 'Tariq Sefrioui',
                'notes' => 'Identité export Europe & packaging.',
            ],
            [
                'company' => 'Clinique Santé Plus',
                'value' => 120000,
                'stage' => 'negociation',
                'service' => 'SEO + Ads',
                'days_in_stage' => 2,
                'owner' => 'Yasmine Benali',
                'probability' => 85,
                'contact' => 'Direction Générale',
                'notes' => 'Contrat annuel en relecture juridique.',
            ],
            [
                'company' => 'ImmoGrand Prestige',
                'value' => 75000,
                'stage' => 'negociation',
                'service' => 'Social',
                'days_in_stage' => 9,
                'owner' => 'Rachid Daoudi',
                'probability' => 80,
                'contact' => 'Mounir El Fassi',
                'notes' => 'Ajustement SLA reporting hebdomadaire.',
            ],
            [
                'company' => 'NovaTech Solutions',
                'value' => 14000,
                'stage' => 'gagne',
                'service' => 'Google Ads',
                'days_in_stage' => 1,
                'owner' => 'Sara Amrani',
                'probability' => 100,
                'contact' => 'Sami Benjelloun',
                'notes' => 'Contrat signé et acompte reçu.',
            ],
        ];

        foreach ($deals as $deal) {
            DB::table('crm_deals')->updateOrInsert(
                ['company' => $deal['company'], 'service' => $deal['service']],
                [
                    'client_id' => $clientIds[$deal['company']] ?? null,
                    'value' => $deal['value'],
                    'stage' => $deal['stage'],
                    'days_in_stage' => $deal['days_in_stage'],
                    'owner' => $deal['owner'],
                    'probability' => $deal['probability'],
                    'contact' => $deal['contact'],
                    'notes' => $deal['notes'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM client projects.
     *
     * @param  array<string, int>  $clientIds
     */
    private function seedProjects(array $clientIds, \DateTimeInterface $now): void
    {
        $projects = [
            [
                'code' => 'PRJ-0124',
                'title' => 'Refonte Site + SEO',
                'client_name' => 'CasaImmo Pro',
                'service' => 'Web + SEO',
                'team' => [
                    ['initials' => 'YB', 'color' => '#1d4ed8', 'name' => 'Yasmine Benali'],
                    ['initials' => 'KB', 'color' => '#6d28d9', 'name' => 'Karim Barradi'],
                ],
                'deadline' => '28 mai 2026',
                'progress' => 72,
                'budget' => 32000,
                'status' => 'active',
                'description' => 'Architecture Next/React + redirections 301 + maillage sémantique.',
            ],
            [
                'code' => 'PRJ-0125',
                'title' => 'Campagne Google Ads',
                'client_name' => 'NovaTech Solutions',
                'service' => 'Google Ads',
                'team' => [
                    ['initials' => 'SA', 'color' => '#b45309', 'name' => 'Sara Amrani'],
                ],
                'deadline' => 'Récurrent',
                'progress' => 90,
                'budget' => 14000,
                'status' => 'active',
                'description' => 'Search + Performance Max B2B avec tracking Server-Side.',
            ],
            [
                'code' => 'PRJ-0126',
                'title' => 'Stratégie Social Media',
                'client_name' => 'Marrakech Luxe Hotels',
                'service' => 'Social',
                'team' => [
                    ['initials' => 'MA', 'color' => '#147a4b', 'name' => 'Mohamed Alami'],
                    ['initials' => 'LF', 'color' => '#0e7490', 'name' => 'Leila Fassi'],
                ],
                'deadline' => 'Récurrent',
                'progress' => 55,
                'budget' => 24000,
                'status' => 'active',
                'description' => 'Production 16 formats/mois + community management multilingue.',
            ],
            [
                'code' => 'PRJ-0127',
                'title' => 'Identité Visuelle',
                'client_name' => 'Jardin Bio SARL',
                'service' => 'Branding',
                'team' => [
                    ['initials' => 'LF', 'color' => '#0e7490', 'name' => 'Leila Fassi'],
                ],
                'deadline' => '20 mai 2026',
                'progress' => 40,
                'budget' => 8500,
                'status' => 'late',
                'description' => 'Charte graphique complète, logotype et déclinaisons packaging.',
            ],
            [
                'code' => 'PRJ-0128',
                'title' => 'Prod. Vidéo Promotionnelle',
                'client_name' => 'Océan Travel Agency',
                'service' => 'Vidéo',
                'team' => [
                    ['initials' => 'AH', 'color' => '#0e7490', 'name' => 'Amine Haddad'],
                    ['initials' => 'KB', 'color' => '#6d28d9', 'name' => 'Karim Barradi'],
                ],
                'deadline' => '01 juin 2026',
                'progress' => 30,
                'budget' => 21000,
                'status' => 'pending',
                'description' => 'Tournage drone côte Atlantique + étalonnage 4K.',
            ],
            [
                'code' => 'PRJ-0129',
                'title' => 'Email Marketing Setup',
                'client_name' => 'Atlas Pharma SARL',
                'service' => 'Email',
                'team' => [
                    ['initials' => 'MA', 'color' => '#147a4b', 'name' => 'Mohamed Alami'],
                ],
                'deadline' => '15 juin 2026',
                'progress' => 85,
                'budget' => 18500,
                'status' => 'active',
                'description' => 'Séquences automatisées CRM + segmentation officines.',
            ],
        ];

        foreach ($projects as $project) {
            DB::table('crm_projects')->updateOrInsert(
                ['code' => $project['code']],
                [
                    'client_id' => $clientIds[$project['client_name']] ?? null,
                    'title' => $project['title'],
                    'client_name' => $project['client_name'],
                    'service' => $project['service'],
                    'team' => json_encode($project['team'], JSON_UNESCAPED_UNICODE),
                    'deadline' => $project['deadline'],
                    'progress' => $project['progress'],
                    'budget' => $project['budget'],
                    'status' => $project['status'],
                    'description' => $project['description'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM Kanban board tasks.
     *
     * @param  array<string, int>  $clientIds
     */
    private function seedKanbanTasks(array $clientIds, \DateTimeInterface $now): void
    {
        $tasks = [
            ['title' => 'Audit SEO CasaImmo', 'client_name' => 'CasaImmo Pro', 'service' => 'SEO', 'priority' => 'high', 'column_name' => 'todo', 'assignee' => 'Mohamed Alami', 'due_date' => '22 mai'],
            ['title' => 'Setup Meta Ads — Atlas', 'client_name' => 'Atlas Pharma SARL', 'service' => 'Ads', 'priority' => 'med', 'column_name' => 'todo', 'assignee' => 'Sara Amrani', 'due_date' => '24 mai'],
            ['title' => 'Rédaction 10 articles blog', 'client_name' => 'NovaTech Solutions', 'service' => 'Content', 'priority' => 'low', 'column_name' => 'todo', 'assignee' => 'Mohamed Alami', 'due_date' => '29 mai'],
            ['title' => 'Design Posts Instagram', 'client_name' => 'Marrakech Luxe Hotels', 'service' => 'Social', 'priority' => 'high', 'column_name' => 'doing', 'assignee' => 'Leila Fassi', 'due_date' => '21 mai'],
            ['title' => 'Optimisation Landing Page', 'client_name' => 'CasaImmo Pro', 'service' => 'Web', 'priority' => 'med', 'column_name' => 'doing', 'assignee' => 'Karim Barradi', 'due_date' => '25 mai'],
            ['title' => 'Report mensuel Google Ads', 'client_name' => 'NovaTech Solutions', 'service' => 'Ads', 'priority' => 'high', 'column_name' => 'doing', 'assignee' => 'Sara Amrani', 'due_date' => '23 mai'],
            ['title' => 'Maquette site Océan Travel', 'client_name' => 'Océan Travel Agency', 'service' => 'Web', 'priority' => 'med', 'column_name' => 'review', 'assignee' => 'Karim Barradi', 'due_date' => '20 mai'],
            ['title' => 'Script vidéo promotionnelle', 'client_name' => 'Océan Travel Agency', 'service' => 'Vidéo', 'priority' => 'low', 'column_name' => 'review', 'assignee' => 'Amine Haddad', 'due_date' => '22 mai'],
            ['title' => 'Rapport SEO Atlas Pharma', 'client_name' => 'Atlas Pharma SARL', 'service' => 'SEO', 'priority' => 'low', 'column_name' => 'done', 'assignee' => 'Mohamed Alami', 'due_date' => '18 mai'],
            ['title' => 'Facture INV-0889 envoyée', 'client_name' => 'NovaTech Solutions', 'service' => 'Finance', 'priority' => 'low', 'column_name' => 'done', 'assignee' => 'Yasmine Benali', 'due_date' => '17 mai'],
        ];

        foreach ($tasks as $task) {
            DB::table('crm_kanban_tasks')->updateOrInsert(
                ['title' => $task['title'], 'client_name' => $task['client_name']],
                [
                    'client_id' => $clientIds[$task['client_name']] ?? null,
                    'service' => $task['service'],
                    'priority' => $task['priority'],
                    'column_name' => $task['column_name'],
                    'assignee' => $task['assignee'],
                    'due_date' => $task['due_date'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM dashboard daily tasks.
     */
    private function seedDailyTasks(\DateTimeInterface $now): void
    {
        $today = $now->format('Y-m-d');

        $tasks = [
            ['title' => 'Brief Atlas Pharma — SEO', 'assignee' => 'Mohamed', 'scheduled_time' => '09:00', 'priority' => 'low', 'done' => true],
            ['title' => 'Rapport mensuel CasaImmo', 'assignee' => 'Yasmine', 'scheduled_time' => '11:00', 'priority' => 'high', 'done' => false],
            ['title' => 'Review créa — Marrakech Luxe', 'assignee' => 'Équipe Design', 'scheduled_time' => '14:00', 'priority' => 'med', 'done' => false],
            ['title' => 'Appel commercial NovaTech', 'assignee' => 'Karim', 'scheduled_time' => '16:30', 'priority' => 'high', 'done' => false],
            ['title' => 'Envoi facture #INV-0891', 'assignee' => 'Comptabilité', 'scheduled_time' => '08:00', 'priority' => 'low', 'done' => true],
        ];

        foreach ($tasks as $task) {
            DB::table('crm_daily_tasks')->updateOrInsert(
                ['title' => $task['title'], 'scheduled_time' => $task['scheduled_time']],
                [
                    'assignee' => $task['assignee'],
                    'priority' => $task['priority'],
                    'done' => $task['done'],
                    'task_date' => $today,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM quotes & contracts (with nullable Début PDF attachment columns) and return [number => id].
     *
     * @param  array<string, int>  $clientIds
     * @return array<string, int>
     */
    private function seedQuotes(array $clientIds, \DateTimeInterface $now): array
    {
        $quotes = [
            [
                'number' => 'DEV-0245',
                'client_name' => 'Clinique Santé Plus',
                'services' => ['SEO', 'Ads', 'Web'],
                'amount' => 120000,
                'created_label' => '14 mai 2026',
                'valid_until' => '14 juin 2026',
                'status' => 'pending',
            ],
            [
                'number' => 'DEV-0244',
                'client_name' => 'AutoLuxe Maroc',
                'services' => ['Vidéo', 'Social'],
                'amount' => 95000,
                'created_label' => '12 mai 2026',
                'valid_until' => '12 juin 2026',
                'status' => 'pending',
            ],
            [
                'number' => 'DEV-0243',
                'client_name' => 'NovaTech Solutions',
                'services' => ['Google Ads'],
                'amount' => 14000,
                'created_label' => '08 mai 2026',
                'valid_until' => 'Signé',
                'status' => 'accepted',
            ],
            [
                'number' => 'DEV-0242',
                'client_name' => 'Jardin Bio SARL',
                'services' => ['Branding', 'Social'],
                'amount' => 28000,
                'created_label' => '03 mai 2026',
                'valid_until' => 'Expiré',
                'status' => 'expired',
            ],
        ];

        $ids = [];

        foreach ($quotes as $quote) {
            DB::table('crm_quotes')->updateOrInsert(
                ['number' => $quote['number']],
                [
                    'client_id' => $clientIds[$quote['client_name']] ?? null,
                    'client_name' => $quote['client_name'],
                    'services' => json_encode($quote['services'], JSON_UNESCAPED_UNICODE),
                    'amount' => $quote['amount'],
                    'created_label' => $quote['created_label'],
                    'valid_until' => $quote['valid_until'],
                    'status' => $quote['status'],
                    'debut_pdf_name' => null,
                    'debut_pdf_path' => null,
                    'debut_pdf_size' => null,
                    'debut_pdf_uploaded_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );

            $ids[$quote['number']] = (int) DB::table('crm_quotes')
                ->where('number', $quote['number'])
                ->value('id');
        }

        return $ids;
    }

    /**
     * Seed CRM invoices, linking to clients and source quotes where applicable.
     *
     * @param  array<string, int>  $clientIds
     * @param  array<string, int>  $quoteIds
     */
    private function seedInvoices(array $clientIds, array $quoteIds, \DateTimeInterface $now): void
    {
        $invoices = [
            ['number' => 'INV-0891', 'client_name' => 'CasaImmo Pro', 'services' => ['Web + SEO'], 'amount_ht' => 26667, 'tva_rate' => 20, 'issue_date' => '15 mai 2026', 'due_date' => '30 mai 2026', 'status' => 'pending', 'quote_number' => null],
            ['number' => 'INV-0890', 'client_name' => 'Atlas Pharma SARL', 'services' => ['Social', 'Content'], 'amount_ht' => 15417, 'tva_rate' => 20, 'issue_date' => '12 mai 2026', 'due_date' => '27 mai 2026', 'status' => 'paid', 'quote_number' => null],
            ['number' => 'INV-0889', 'client_name' => 'NovaTech Solutions', 'services' => ['Google Ads'], 'amount_ht' => 11667, 'tva_rate' => 20, 'issue_date' => '10 mai 2026', 'due_date' => '25 mai 2026', 'status' => 'paid', 'quote_number' => 'DEV-0243'],
            ['number' => 'INV-0888', 'client_name' => 'Marrakech Luxe Hotels', 'services' => ['SEO', 'Ads'], 'amount_ht' => 20000, 'tva_rate' => 20, 'issue_date' => '08 mai 2026', 'due_date' => '23 mai 2026', 'status' => 'late', 'quote_number' => null],
            ['number' => 'INV-0887', 'client_name' => 'Océan Travel Agency', 'services' => ['Vidéo'], 'amount_ht' => 17500, 'tva_rate' => 20, 'issue_date' => '05 mai 2026', 'due_date' => '20 mai 2026', 'status' => 'paid', 'quote_number' => null],
        ];

        foreach ($invoices as $invoice) {
            $quoteNumber = $invoice['quote_number'];

            DB::table('crm_invoices')->updateOrInsert(
                ['number' => $invoice['number']],
                [
                    'client_id' => $clientIds[$invoice['client_name']] ?? null,
                    'quote_id' => $quoteNumber !== null ? ($quoteIds[$quoteNumber] ?? null) : null,
                    'client_name' => $invoice['client_name'],
                    'services' => json_encode($invoice['services'], JSON_UNESCAPED_UNICODE),
                    'amount_ht' => $invoice['amount_ht'],
                    'tva_rate' => $invoice['tva_rate'],
                    'issue_date' => $invoice['issue_date'],
                    'due_date' => $invoice['due_date'],
                    'status' => $invoice['status'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM paid media campaigns.
     *
     * @param  array<string, int>  $clientIds
     */
    private function seedCampaigns(array $clientIds, \DateTimeInterface $now): void
    {
        $campaigns = [
            ['name' => 'Marrakech Luxe — Printemps', 'client_name' => 'Marrakech Luxe Hotels', 'platform' => 'Meta', 'budget' => 15000, 'spent' => 12400, 'impressions' => 1200000, 'clicks' => 34200, 'conversions' => 892, 'roas' => 6.2, 'status' => 'active'],
            ['name' => 'NovaTech — Lead Gen B2B', 'client_name' => 'NovaTech Solutions', 'platform' => 'Google', 'budget' => 8000, 'spent' => 7100, 'impressions' => 480000, 'clicks' => 12800, 'conversions' => 340, 'roas' => 4.9, 'status' => 'active'],
            ['name' => 'CasaImmo — Branding Anfa', 'client_name' => 'CasaImmo Pro', 'platform' => 'Meta', 'budget' => 12000, 'spent' => 9800, 'impressions' => 890000, 'clicks' => 21500, 'conversions' => 210, 'roas' => 3.1, 'status' => 'active'],
            ['name' => 'Atlas Pharma — Visibilité Pro', 'client_name' => 'Atlas Pharma SARL', 'platform' => 'LinkedIn', 'budget' => 6000, 'spent' => 4200, 'impressions' => 120000, 'clicks' => 4300, 'conversions' => 78, 'roas' => 5.4, 'status' => 'active'],
            ['name' => 'AutoLuxe — Remarketing', 'client_name' => 'AutoLuxe Maroc', 'platform' => 'Google', 'budget' => 10000, 'spent' => 6000, 'impressions' => 340000, 'clicks' => 9800, 'conversions' => 188, 'roas' => 3.8, 'status' => 'pending'],
        ];

        foreach ($campaigns as $campaign) {
            DB::table('crm_campaigns')->updateOrInsert(
                ['name' => $campaign['name']],
                [
                    'client_id' => $clientIds[$campaign['client_name']] ?? null,
                    'client_name' => $campaign['client_name'],
                    'platform' => $campaign['platform'],
                    'budget' => $campaign['budget'],
                    'spent' => $campaign['spent'],
                    'impressions' => $campaign['impressions'],
                    'clicks' => $campaign['clicks'],
                    'conversions' => $campaign['conversions'],
                    'roas' => $campaign['roas'],
                    'status' => $campaign['status'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM team members directory and link each to their auth user where present.
     */
    private function seedMembers(\DateTimeInterface $now): void
    {
        $usersByEmail = DB::table('users')->pluck('id', 'email');
        $usersByName = DB::table('users')->pluck('id', 'name');

        $members = [
            ['initials' => 'AS', 'name' => 'Admin Skaii', 'role' => 'Directeur Général', 'department' => 'Direction', 'color' => '#0e1015', 'stat_label' => 'Clients', 'stat_value' => '307', 'email' => 'ceo@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'YB', 'name' => 'Yasmine Benali', 'role' => 'Directrice Commerciale', 'department' => 'Commercial', 'color' => '#1d4ed8', 'stat_label' => 'Clients', 'stat_value' => '9', 'email' => 'yasmine@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'MA', 'name' => 'Mohamed Alami', 'role' => 'Chef de Projet SEO', 'department' => 'Blog & SEO', 'color' => '#147a4b', 'stat_label' => 'Projets', 'stat_value' => '12', 'email' => 'mohamed@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'KB', 'name' => 'Karim Barradi', 'role' => 'Dev Full-Stack', 'department' => 'Développement', 'color' => '#6d28d9', 'stat_label' => 'Projets', 'stat_value' => '8', 'email' => 'karim@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'SA', 'name' => 'Sara Amrani', 'role' => 'Ads Manager', 'department' => 'Media Buy', 'color' => '#b45309', 'stat_label' => 'Camps.', 'stat_value' => '15', 'email' => 'sara@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'LF', 'name' => 'Leila Fassi', 'role' => 'Graphic Designer', 'department' => 'Infographie', 'color' => '#0e7490', 'stat_label' => 'Designs', 'stat_value' => '24', 'email' => 'leila@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'RD', 'name' => 'Rachid Daoudi', 'role' => 'Social Media Manager', 'department' => 'Social Media', 'color' => '#d97706', 'stat_label' => 'Comptes', 'stat_value' => '18', 'email' => 'rachid@skaii.service', 'contract_type' => 'CDI'],
            ['initials' => 'AH', 'name' => 'Amine Haddad', 'role' => 'Réalisateur Vidéo', 'department' => 'Audiovisuel', 'color' => '#0369a1', 'stat_label' => 'Projets', 'stat_value' => '6', 'email' => 'amine@skaii.service', 'contract_type' => 'Freelance'],
        ];

        foreach ($members as $member) {
            $userId = $usersByEmail[$member['email']] ?? $usersByName[$member['name']] ?? null;

            DB::table('crm_members')->updateOrInsert(
                ['email' => $member['email']],
                [
                    'user_id' => $userId,
                    'initials' => $member['initials'],
                    'name' => $member['name'],
                    'role' => $member['role'],
                    'department' => $member['department'],
                    'color' => $member['color'],
                    'stat_label' => $member['stat_label'],
                    'stat_value' => $member['stat_value'],
                    'contract_type' => $member['contract_type'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed CRM recent activity feed.
     */
    private function seedActivities(\DateTimeInterface $now): void
    {
        $activities = [
            ['title' => 'Paiement reçu', 'detail' => 'Atlas Pharma SARL · 18 500 MAD', 'time_label' => 'Il y a 12 min', 'tone' => 'green', 'icon' => 'payment'],
            ['title' => 'Nouveau devis accepté', 'detail' => 'CasaImmo Pro · Refonte Web', 'time_label' => 'Il y a 45 min', 'tone' => 'blue', 'icon' => 'quote'],
            ['title' => 'Campagne lancée', 'detail' => 'Google Ads NovaTech Solutions', 'time_label' => 'Il y a 1h 20', 'tone' => 'amber', 'icon' => 'campaign'],
            ['title' => 'Nouveau prospect', 'detail' => 'Jardin Bio SARL · Secteur Bio', 'time_label' => 'Il y a 2h', 'tone' => 'purple', 'icon' => 'prospect'],
            ['title' => 'Projet livré', 'detail' => 'Site Web Océan Travel Agency', 'time_label' => 'Il y a 3h', 'tone' => 'green', 'icon' => 'project'],
        ];

        foreach ($activities as $activity) {
            DB::table('crm_activities')->updateOrInsert(
                ['title' => $activity['title'], 'detail' => $activity['detail']],
                [
                    'time_label' => $activity['time_label'],
                    'tone' => $activity['tone'],
                    'icon' => $activity['icon'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed agency-wide configuration and notification flags.
     */
    private function seedAgencySettings(\DateTimeInterface $now): void
    {
        DB::table('agency_settings')->updateOrInsert(
            ['ice' => '002849102000048'],
            [
                'agency_name' => 'Skaii Service',
                'email' => 'contact@skaii.service',
                'phone' => '+212 522 48 90 12',
                'address' => 'Bd d’Anfa, Casablanca, Maroc',
                'currency' => 'MAD',
                'tva_rate' => 20,
                'invoice_prefix' => 'INV-',
                'quote_prefix' => 'DEV-',
                'payment_delay_days' => 15,
                'rib' => '007 780 0004921000304821 94',
                'legal_mentions' => 'Skaii Service SARL — IF: 40928174 — ICE: 002849102000048 — RC: 512849 Casablanca',
                'notify_new_client' => true,
                'notify_payment_received' => true,
                'notify_overdue_invoice' => true,
                'notify_weekly_report' => false,
                'two_factor_enabled' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
    }
}
