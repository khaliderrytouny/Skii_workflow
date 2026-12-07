<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class WorkflowSeeder extends Seeder
{
    /**
     * Seed the Workflow V2.2 tables (users, spaces, goals, templates, tasks, messages, resources, remarks).
     */
    public function run(): void
    {
        $now = now();
        $weekStart = $now->copy()->startOfWeek();
        $weekIso = $weekStart->toDateString();
        $dueThu = $weekStart->copy()->addDays(3)->toDateString();
        $dueFri = $weekStart->copy()->addDays(4)->toDateString();

        $userIds = $this->seedUsers($now);
        $spaceIds = $this->seedSpaces($userIds, $now);
        $this->seedGoals($weekIso, $userIds['ro'], $now);
        $this->seedTemplates($userIds, $spaceIds, $now);
        $this->seedTasks($weekIso, $dueThu, $dueFri, $userIds, $spaceIds, $now);
        $this->seedMessagesAndReplies($weekIso, $userIds, $now);
        $this->seedPrivateMessages($userIds, $now);
        $this->seedResources($userIds['ceo'], $spaceIds['casa_immo'], $now);
        $this->seedRemarks($weekIso, $userIds['mohamed'], $now);
    }

    /**
     * Create or update the 8 demo Workflow accounts and return a keyed map of user IDs.
     *
     * @return array<string, int>
     */
    private function seedUsers(\DateTimeInterface $now): array
    {
        $accounts = [
            'ceo' => [
                'name' => 'Admin Skaii',
                'email' => 'ceo@skaii.service',
                'role' => 'ceo',
                'dept' => null,
            ],
            'ro' => [
                'name' => 'Yasmine Benali',
                'email' => 'ro@skaii.service',
                'role' => 'ro',
                'dept' => null,
            ],
            'mohamed' => [
                'name' => 'Mohamed Alami',
                'email' => 'mohamed@skaii.service',
                'role' => 'team',
                'dept' => 'Blog & SEO',
            ],
            'karim' => [
                'name' => 'Karim Barradi',
                'email' => 'karim@skaii.service',
                'role' => 'team',
                'dept' => 'Développement',
            ],
            'sara' => [
                'name' => 'Sara Amrani',
                'email' => 'sara@skaii.service',
                'role' => 'team',
                'dept' => 'Social Media',
            ],
            'leila' => [
                'name' => 'Leila Fassi',
                'email' => 'leila@skaii.service',
                'role' => 'team',
                'dept' => 'Infographie',
            ],
            'rachid' => [
                'name' => 'Rachid Daoudi',
                'email' => 'rachid@skaii.service',
                'role' => 'team',
                'dept' => 'Social Media',
            ],
            'amine' => [
                'name' => 'Amine Haddad',
                'email' => 'amine@skaii.service',
                'role' => 'team',
                'dept' => 'Audiovisuel',
            ],
        ];

        $hashedPassword = Hash::make('SkaiiDemo2026!');
        $ids = [];

        foreach ($accounts as $key => $account) {
            $user = User::query()->updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => $hashedPassword,
                    'role' => $account['role'],
                    'dept' => $account['dept'],
                    'is_active' => true,
                ]
            );

            if ($user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => $now])->save();
            }

            $ids[$key] = (int) $user->id;
        }

        return $ids;
    }

    /**
     * Seed collaborative project/group spaces and their members.
     *
     * @param  array<string, int>  $userIds
     * @return array<string, int>
     */
    private function seedSpaces(array $userIds, \DateTimeInterface $now): array
    {
        $spaces = [
            'casa_immo' => [
                'kind' => 'project',
                'name' => 'Refonte CasaImmo Pro',
                'description' => 'Refonte complète du portail immobilier et migration SEO technique.',
                'members' => [$userIds['mohamed'], $userIds['karim'], $userIds['leila']],
            ],
            'marrakech_luxe' => [
                'kind' => 'project',
                'name' => 'Lancement Été Marrakech Luxe',
                'description' => 'Campagne 360° Social Media, Paid Ads et production vidéo.',
                'members' => [$userIds['sara'], $userIds['leila'], $userIds['rachid'], $userIds['amine']],
            ],
            'acquisition_cell' => [
                'kind' => 'group',
                'name' => 'Cellule Acquisition & Performance',
                'description' => 'Coordination hebdomadaire SEO, Ads et Analytics.',
                'members' => [$userIds['mohamed'], $userIds['sara'], $userIds['rachid']],
            ],
        ];

        $spaceIds = [];

        foreach ($spaces as $key => $space) {
            DB::table('workflow_spaces')->updateOrInsert(
                ['kind' => $space['kind'], 'name' => $space['name']],
                [
                    'description' => $space['description'],
                    'is_active' => true,
                    'created_by' => $userIds['ro'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );

            $spaceId = (int) DB::table('workflow_spaces')
                ->where('kind', $space['kind'])
                ->where('name', $space['name'])
                ->value('id');

            $spaceIds[$key] = $spaceId;

            foreach ($space['members'] as $memberId) {
                DB::table('workflow_space_user')->updateOrInsert(
                    ['space_id' => $spaceId, 'user_id' => $memberId],
                    ['created_at' => $now, 'updated_at' => $now]
                );
            }
        }

        return $spaceIds;
    }

    /**
     * Seed weekly goals (Global and per-department).
     */
    private function seedGoals(string $weekIso, int $updatedBy, \DateTimeInterface $now): void
    {
        $goals = [
            'Global' => 'Dépasser 1,05M MAD de facturation mensuelle et maintenir un délai de validation < 24h sur tous les pôles.',
            'Social Media' => 'Livrer le calendrier éditorial Juin pour Marrakech Luxe et BioNature avant jeudi 16h.',
            'Blog & SEO' => 'Finaliser l’audit technique CasaImmo Pro + 10 articles piliers NovaTech.',
            'Infographie' => 'Boucler le pack packaging Argan Bio et les 12 visuels Meta Ads.',
            'Développement' => 'Déployer le tunnel de prise de RDV AutoGarage et la staging CasaImmo.',
            'Audiovisuel' => 'Finaliser le montage 4K Océan Travel Agency et les Reels verticaux.',
        ];

        foreach ($goals as $scope => $body) {
            DB::table('workflow_goals')->updateOrInsert(
                ['week_iso' => $weekIso, 'scope' => $scope],
                [
                    'body' => $body,
                    'updated_by' => $updatedBy,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed recurring action templates and link them to spaces.
     *
     * @param  array<string, int>  $userIds
     * @param  array<string, int>  $spaceIds
     */
    private function seedTemplates(array $userIds, array $spaceIds, \DateTimeInterface $now): void
    {
        $templates = [
            [
                'user_id' => $userIds['mohamed'],
                'title' => 'Relevé hebdomadaire positions SEO clients VIP',
                'detail' => 'Exporter le rapport Search Console + Ahrefs pour les 5 comptes prioritaires.',
                'spaces' => [$spaceIds['casa_immo']],
            ],
            [
                'user_id' => $userIds['karim'],
                'title' => 'Vérification sauvegardes & uptime sites clients',
                'detail' => 'Contrôler les certificats SSL, backups nocturnes et scores Core Web Vitals.',
                'spaces' => [$spaceIds['casa_immo']],
            ],
        ];

        foreach ($templates as $tpl) {
            $existingId = DB::table('workflow_templates')
                ->where('user_id', $tpl['user_id'])
                ->where('title', $tpl['title'])
                ->value('id');

            if ($existingId === null) {
                $existingId = DB::table('workflow_templates')->insertGetId([
                    'user_id' => $tpl['user_id'],
                    'title' => $tpl['title'],
                    'detail' => $tpl['detail'],
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach ($tpl['spaces'] as $spaceId) {
                DB::table('workflow_template_space')->updateOrInsert(
                    ['template_id' => $existingId, 'space_id' => $spaceId],
                    []
                );
            }
        }
    }

    /**
     * Seed weekly workflow tasks and attach them to their collaborative spaces.
     *
     * @param  array<string, int>  $userIds
     * @param  array<string, int>  $spaceIds
     */
    private function seedTasks(
        string $weekIso,
        string $dueThu,
        string $dueFri,
        array $userIds,
        array $spaceIds,
        \DateTimeInterface $now
    ): void {
        $tasks = [
            [
                'user_id' => $userIds['karim'],
                'title' => 'Staging portail CasaImmo & intégration filtres',
                'detail' => 'Déployer la version staging avec recherche multi-critères et temps de chargement < 1.2s.',
                'due_date' => $dueFri,
                'status' => 'review',
                'links' => 'https://github.com',
                'note' => 'Build optimisé et testé sur mobile + desktop.',
                'feedback' => null,
                'validated_by' => null,
                'validated_at' => null,
                'spaces' => [$spaceIds['casa_immo']],
            ],
            [
                'user_id' => $userIds['mohamed'],
                'title' => 'Audit sémantique & plan de redirection 301',
                'detail' => 'Mapper les 240 URLs prioritaires avant la mise en production.',
                'due_date' => $dueThu,
                'status' => 'review',
                'links' => 'https://docs.google.com',
                'note' => 'Fichier complet prêt pour revue RO.',
                'feedback' => null,
                'validated_by' => null,
                'validated_at' => null,
                'spaces' => [$spaceIds['casa_immo'], $spaceIds['acquisition_cell']],
            ],
            [
                'user_id' => $userIds['leila'],
                'title' => 'Déclinaisons carrousels Instagram Marrakech Luxe',
                'detail' => '8 visuels format 4:5 + 4 templates Story.',
                'due_date' => $dueThu,
                'status' => 'doing',
                'links' => 'https://www.figma.com',
                'note' => '6/8 finalisés, export HD en cours.',
                'feedback' => null,
                'validated_by' => null,
                'validated_at' => null,
                'spaces' => [$spaceIds['marrakech_luxe']],
            ],
            [
                'user_id' => $userIds['amine'],
                'title' => 'Montage teaser 4K Océan Travel',
                'detail' => 'Version 30s + coupe verticale 15s pour Reels/TikTok.',
                'due_date' => $dueFri,
                'status' => 'todo',
                'links' => null,
                'note' => null,
                'feedback' => null,
                'validated_by' => null,
                'validated_at' => null,
                'spaces' => [$spaceIds['marrakech_luxe']],
            ],
            [
                'user_id' => $userIds['sara'],
                'title' => 'Optimisation enchères Meta Ads & Google Ads',
                'detail' => 'Réallocation budget vers adsets ROAS > 5x.',
                'due_date' => $dueThu,
                'status' => 'done',
                'links' => 'https://ads.google.com',
                'note' => 'ROAS moyen porté à 5,1x cette semaine.',
                'feedback' => 'Excellent arbitrage sur les campagnes Search.',
                'validated_by' => $userIds['ro'],
                'validated_at' => $now,
                'spaces' => [$spaceIds['marrakech_luxe'], $spaceIds['acquisition_cell']],
            ],
        ];

        foreach ($tasks as $task) {
            $taskId = DB::table('workflow_tasks')
                ->where('week_iso', $weekIso)
                ->where('user_id', $task['user_id'])
                ->where('title', $task['title'])
                ->value('id');

            if ($taskId === null) {
                $taskId = DB::table('workflow_tasks')->insertGetId([
                    'week_iso' => $weekIso,
                    'user_id' => $task['user_id'],
                    'template_id' => null,
                    'title' => $task['title'],
                    'detail' => $task['detail'],
                    'due_date' => $task['due_date'],
                    'status' => $task['status'],
                    'links' => $task['links'],
                    'note' => $task['note'],
                    'feedback' => $task['feedback'],
                    'validated_by' => $task['validated_by'],
                    'validated_at' => $task['validated_at'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            foreach ($task['spaces'] as $spaceId) {
                DB::table('workflow_task_space')->updateOrInsert(
                    ['task_id' => $taskId, 'space_id' => $spaceId],
                    []
                );
            }
        }
    }

    /**
     * Seed broadcast workflow messages, frozen recipients, and collaborator replies.
     *
     * @param  array<string, int>  $userIds
     */
    private function seedMessagesAndReplies(string $weekIso, array $userIds, \DateTimeInterface $now): void
    {
        $messages = [
            'sprint' => [
                'from_user_id' => $userIds['ceo'],
                'title' => 'Sprint Hebdomadaire — Priorités Comptes Clés',
                'body' => "Bonjour à toute l’équipe,\n\nCette semaine, focus absolu sur la livraison des maquettes CasaImmo Pro et les rapports de performance Q2 pour nos comptes Hôtellerie & Pharma.\nMerci de déposer vos liens Drive avant jeudi 17h pour validation.",
                'links' => 'https://drive.google.com',
                'audience_label' => 'Toutes les équipes',
                'recipients' => [
                    $userIds['mohamed'],
                    $userIds['karim'],
                    $userIds['sara'],
                    $userIds['leila'],
                    $userIds['rachid'],
                    $userIds['amine'],
                ],
            ],
            'crea_review' => [
                'from_user_id' => $userIds['ro'],
                'title' => 'Point validation créas Marrakech Luxe Hotels',
                'body' => 'Le client valide la direction artistique mardi à 15h. Merci de préparer les déclinaisons Story et Carrousel dans le dossier partagé.',
                'links' => 'https://www.figma.com',
                'audience_label' => 'Social Media · Infographie',
                'recipients' => [
                    $userIds['sara'],
                    $userIds['leila'],
                    $userIds['rachid'],
                ],
            ],
        ];

        $messageIds = [];

        foreach ($messages as $key => $msg) {
            $msgId = DB::table('workflow_messages')
                ->where('week_iso', $weekIso)
                ->where('from_user_id', $msg['from_user_id'])
                ->where('title', $msg['title'])
                ->value('id');

            if ($msgId === null) {
                $msgId = DB::table('workflow_messages')->insertGetId([
                    'week_iso' => $weekIso,
                    'from_user_id' => $msg['from_user_id'],
                    'title' => $msg['title'],
                    'body' => $msg['body'],
                    'links' => $msg['links'],
                    'audience_label' => $msg['audience_label'],
                    'published_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $messageIds[$key] = $msgId;

            foreach ($msg['recipients'] as $recipientId) {
                DB::table('workflow_message_recipient')->updateOrInsert(
                    ['message_id' => $msgId, 'user_id' => $recipientId],
                    ['read_at' => null]
                );
            }
        }

        $replyBody = 'Bien reçu Yasmine, les 6 déclinaisons Carrousel seront prêtes à 14h.';
        $replyExists = DB::table('workflow_replies')
            ->where('message_id', $messageIds['crea_review'])
            ->where('user_id', $userIds['leila'])
            ->where('body', $replyBody)
            ->exists();

        if (! $replyExists) {
            DB::table('workflow_replies')->insert([
                'message_id' => $messageIds['crea_review'],
                'user_id' => $userIds['leila'],
                'body' => $replyBody,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    /**
     * Seed 1-to-1 private messages between collaborator and RO.
     *
     * @param  array<string, int>  $userIds
     */
    private function seedPrivateMessages(array $userIds, \DateTimeInterface $now): void
    {
        $thread = [
            [
                'collaborator_id' => $userIds['mohamed'],
                'from_user_id' => $userIds['mohamed'],
                'body' => 'Bonjour Yasmine, pouvons-nous décaler la livraison de l’article #8 à vendredi matin ?',
            ],
            [
                'collaborator_id' => $userIds['mohamed'],
                'from_user_id' => $userIds['ro'],
                'body' => 'Oui sans problème Mohamed, priorité sur l’audit CasaImmo aujourd’hui.',
            ],
        ];

        foreach ($thread as $entry) {
            $exists = DB::table('workflow_private_messages')
                ->where('collaborator_id', $entry['collaborator_id'])
                ->where('from_user_id', $entry['from_user_id'])
                ->where('body', $entry['body'])
                ->exists();

            if (! $exists) {
                DB::table('workflow_private_messages')->insert([
                    'collaborator_id' => $entry['collaborator_id'],
                    'from_user_id' => $entry['from_user_id'],
                    'body' => $entry['body'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }
    }

    /**
     * Seed shared Drive resource links.
     */
    private function seedResources(int $createdBy, int $casaSpaceId, \DateTimeInterface $now): void
    {
        $resources = [
            [
                'title' => 'Charte Éditoriale & Brandbook Skaii',
                'category' => 'Brand Assets',
                'url' => 'https://drive.google.com',
                'description' => 'Logos vectoriels, typographies Playfair & DM Sans, gabarits présentations.',
                'visibility' => 'all',
            ],
            [
                'title' => 'Kit Architecture SEO & Checklists',
                'category' => 'Templates',
                'url' => 'https://docs.google.com',
                'description' => 'Modèles d’audit technique, plan de redirections et reporting mensuel.',
                'visibility' => 'dept:Blog & SEO',
            ],
            [
                'title' => 'Assets Médias CasaImmo Pro',
                'category' => 'Projets',
                'url' => 'https://drive.google.com',
                'description' => 'Photos HDR des résidences et maquettes Figma validées.',
                'visibility' => 'space:'.$casaSpaceId,
            ],
        ];

        foreach ($resources as $resource) {
            DB::table('workflow_resources')->updateOrInsert(
                ['title' => $resource['title']],
                [
                    'category' => $resource['category'],
                    'url' => $resource['url'],
                    'description' => $resource['description'],
                    'visibility' => $resource['visibility'],
                    'is_active' => true,
                    'created_by' => $createdBy,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }

    /**
     * Seed weekly collaborator remarks / analyses.
     */
    private function seedRemarks(string $weekIso, int $userId, \DateTimeInterface $now): void
    {
        DB::table('workflow_remarks')->updateOrInsert(
            ['week_iso' => $weekIso, 'user_id' => $userId],
            [
                'body' => 'Bonne vélocité sur le mapping SEO. Besoin d’un point de 15 min avec Karim avant mise en prod.',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
    }
}
