import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CreditCard,
  FileCheck2,
  FolderKanban,
  Megaphone,
  Plus,
  Rocket,
  Smile,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { REVENUE_HISTORY, SERVICE_MIX } from '../../data/seed';
import { InteractiveBarChart, InteractiveDonutChart } from '../charts/Charts';
import {
  Button,
  Card,
  KpiCard,
  ProgressBar,
  StatusBadge,
} from '../ui/Primitives';

export const CrmDashboardView: React.FC = () => {
  const { crm, setCurrentPage, toggleDailyTask, addDailyTask } = useApp();
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const currency = crm.settings.currency;
  const activeClients = crm.clients.filter((c) => c.status === 'active').length;
  const activeProjects = crm.projects.filter((p) => p.status !== 'done').length;

  const handleQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addDailyTask(newTaskTitle.trim(), 'Équipe', 'med');
    setNewTaskTitle('');
  };

  const renderActivityIcon = (
    type: 'payment' | 'quote' | 'campaign' | 'prospect' | 'project',
    tone: 'green' | 'blue' | 'amber' | 'purple'
  ) => {
    const toneCls = {
      green: 'bg-[var(--accent-green-soft)] text-[var(--accent-green)]',
      blue: 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]',
      amber: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]',
      purple: 'bg-[var(--accent-purple-soft)] text-[var(--accent-purple)]',
    }[tone];

    const icon =
      type === 'payment' ? (
        <CreditCard className="h-3.5 w-3.5" />
      ) : type === 'quote' ? (
        <FileCheck2 className="h-3.5 w-3.5" />
      ) : type === 'campaign' ? (
        <Rocket className="h-3.5 w-3.5" />
      ) : type === 'prospect' ? (
        <UserPlus className="h-3.5 w-3.5" />
      ) : (
        <FolderKanban className="h-3.5 w-3.5" />
      );

    return (
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${toneCls}`}
      >
        {icon}
      </div>
    );
  };

  return (
    <div className="animate-view space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          accent="green"
          label="Chiffre d'affaires — Mai"
          value="1,04M"
          icon={<TrendingUp className="h-4 w-4" />}
          sub={
            <>
              <span className="font-semibold text-[var(--accent-green)]">▲ 8,3%</span>
              <span>vs avril · Obj. 1M {currency}</span>
            </>
          }
          onClick={() => setCurrentPage('crm-finance')}
        />
        <KpiCard
          accent="blue"
          label="Clients Actifs"
          value={300 + activeClients}
          icon={<Users className="h-4 w-4" />}
          sub={
            <>
              <span className="font-semibold text-[var(--accent-green)]">▲ 22</span>
              <span>nouveaux ce mois</span>
            </>
          }
          onClick={() => setCurrentPage('crm-clients')}
        />
        <KpiCard
          accent="purple"
          label="Projets en Cours"
          value={78 + activeProjects}
          icon={<FolderKanban className="h-4 w-4" />}
          sub={
            <>
              <span className="font-semibold text-[var(--accent-green)]">▲ 12</span>
              <span>livrés cette semaine</span>
            </>
          }
          onClick={() => setCurrentPage('crm-projets')}
        />
        <KpiCard
          accent="amber"
          label="Taux de Satisfaction"
          value="98%"
          icon={<Smile className="h-4 w-4" />}
          sub={
            <>
              <span className="font-semibold text-[var(--accent-green)]">▲ 2pts</span>
              <span>Enquête mai 2026</span>
            </>
          }
          onClick={() => setCurrentPage('crm-rapports')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Revenus Mensuels"
          subtitle={`12 derniers mois · En ${currency} (ligne pointillée = objectif)`}
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('crm-finance')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Détails
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <InteractiveBarChart data={REVENUE_HISTORY} currency={currency} />
          <div className="mt-4 flex items-center gap-5 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--bg-invert)]" />
              Mois courant / survol
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[var(--bg-surface-muted)]" />
              Historique 12 mois
            </span>
          </div>
        </Card>

        <Card title="Mix de Services" subtitle="Répartition CA mai 2026">
          <InteractiveDonutChart
            slices={SERVICE_MIX}
            centerValue="1,04M"
            centerLabel={currency}
          />
        </Card>
      </div>

      {/* 3-Col Operational Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Recent Clients */}
        <Card
          title="Derniers Clients"
          noPadding
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('crm-clients')}
              className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Voir tous →
            </button>
          }
        >
          <div className="divide-y divide-[var(--border-subtle)] px-5">
            {crm.clients.slice(0, 5).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCurrentPage('crm-clients')}
                className="flex w-full cursor-pointer items-center justify-between gap-2 py-3.5 text-left transition hover:opacity-80"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {c.name}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">{c.sector}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <StatusBadge
                    tone={
                      c.status === 'active'
                        ? 'green'
                        : c.status === 'pending'
                        ? 'amber'
                        : 'blue'
                    }
                    label={
                      c.status === 'active'
                        ? 'Actif'
                        : c.status === 'pending'
                        ? 'En cours'
                        : 'Prospect'
                    }
                  />
                  <span className="font-code text-xs text-[var(--text-secondary)]">
                    {c.monthlyRevenue.toLocaleString('fr-FR')}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {/* Daily Tasks */}
        <Card
          title="Tâches du Jour"
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('crm-taches')}
              className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Kanban →
            </button>
          }
        >
          <form onSubmit={handleQuickTask} className="mb-3 flex gap-2">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Ajouter une tâche rapide…"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)]"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)]">
            {crm.dailyTasks.slice(0, 5).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleDailyTask(t.id)}
                className="flex w-full cursor-pointer items-center gap-3 py-2.5 text-left transition hover:opacity-80"
              >
                <span
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition ${
                    t.done
                      ? 'border-[var(--bg-invert)] bg-[var(--bg-invert)] text-[var(--text-invert)]'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  {t.done && <Check className="h-3 w-3" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate text-[13px] font-medium ${
                      t.done
                        ? 'text-[var(--text-muted)] line-through'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {t.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {t.assignee} · {t.time}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    t.priority === 'high'
                      ? 'text-[var(--accent-red)]'
                      : t.priority === 'med'
                      ? 'text-[var(--accent-amber)]'
                      : 'text-[var(--accent-green)]'
                  }`}
                >
                  {t.priority === 'high' ? 'Haut' : t.priority === 'med' ? 'Moy.' : 'Bas'}
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* Activity Feed */}
        <Card
          title="Activité Récente"
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('crm-marketing')}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Megaphone className="h-3.5 w-3.5" />
              Campagnes
            </button>
          }
        >
          <div className="divide-y divide-[var(--border-subtle)]">
            {crm.activities.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                {renderActivityIcon(a.icon, a.tone)}
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] text-[var(--text-primary)]">
                    <strong>{a.title}</strong> — {a.detail}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Objectives */}
      <Card
        title="Objectifs Mai 2026"
        action={
          <span className="rounded-full bg-[var(--accent-green-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-green)]">
            Progression globale : 86%
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Chiffre d&apos;Affaires
            </div>
            <div className="font-editorial mt-1.5 mb-2 text-lg font-bold">
              1 040 000 / 1 000 000
            </div>
            <ProgressBar value={100} tone="green" />
            <div className="mt-1.5 text-[11px] font-medium text-[var(--accent-green)]">
              ▲ Objectif atteint !
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Nouveaux Clients
            </div>
            <div className="font-editorial mt-1.5 mb-2 text-lg font-bold">22 / 30</div>
            <ProgressBar value={73} tone="blue" />
            <div className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              73% · 8 restants
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Projets Livrés
            </div>
            <div className="font-editorial mt-1.5 mb-2 text-lg font-bold">68 / 80</div>
            <ProgressBar value={85} tone="amber" />
            <div className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              85% · 12 restants
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Satisfaction Client
            </div>
            <div className="font-editorial mt-1.5 mb-2 text-lg font-bold">98% / 95%</div>
            <ProgressBar value={100} tone="green" />
            <div className="mt-1.5 text-[11px] font-medium text-[var(--accent-green)]">
              ▲ Dépassé !
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
