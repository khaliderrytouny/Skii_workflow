import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  GripVertical,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CrmProject, KanbanColumn } from '../../types';
import { formatCurrency } from '../../utils/workflow';
import {
  Button,
  Card,
  Drawer,
  FormField,
  inputCls,
  ProgressBar,
  ServiceTag,
  StatusBadge,
} from '../ui/Primitives';

export const CrmProjectsView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, updateProject } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selected, setSelected] = useState<CrmProject | null>(null);

  const currency = crm.settings.currency;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crm.projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.clientName.toLowerCase().includes(q) &&
        !p.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [crm.projects, search, statusFilter]);

  const counts = {
    active: crm.projects.filter((p) => p.status === 'active').length,
    pending: crm.projects.filter((p) => p.status === 'pending').length,
    done: crm.projects.filter((p) => p.status === 'done').length,
    late: crm.projects.filter((p) => p.status === 'late').length,
  };

  return (
    <div className="animate-view space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-card border-t-[3px] border-t-[var(--accent-blue)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En cours
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">{78 + counts.active}</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-amber)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En attente
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">{10 + counts.pending}</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-green)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Livrés ce mois
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">{68 + counts.done}</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-red)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En retard
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold text-[var(--accent-red)]">
            {counts.late}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              className={`${inputCls} pl-9`}
              placeholder="Rechercher un projet ou code…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {(
            [
              ['all', 'Tous'],
              ['active', 'Actifs'],
              ['pending', 'En attente'],
              ['late', 'En retard'],
              ['done', 'Livrés'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setStatusFilter(k)}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === k
                  ? 'border-[var(--bg-invert)] bg-[var(--bg-invert)] text-[var(--text-invert)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={onOpenCreate}>
          + Nouveau Projet
        </Button>
      </div>

      <Card noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="hairline-b text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              <tr>
                <th className="px-5 py-3.5">Projet</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5">Équipe</th>
                <th className="px-4 py-3.5">Deadline</th>
                <th className="px-4 py-3.5">Progression</th>
                <th className="px-4 py-3.5">Budget</th>
                <th className="px-5 py-3.5">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="cursor-pointer transition hover:bg-[var(--bg-surface-hover)]"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-semibold">{p.title}</div>
                    <div className="font-code text-[11px] text-[var(--text-muted)]">
                      {p.code}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                    {p.clientName}
                  </td>
                  <td className="px-4 py-3.5">
                    <ServiceTag label={p.service} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex -space-x-1.5">
                      {p.team.map((m) => (
                        <span
                          key={m.initials + m.name}
                          title={m.name}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[var(--bg-surface)] text-[10px] font-bold text-white"
                          style={{ backgroundColor: m.color }}
                        >
                          {m.initials}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    {p.status === 'late' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--accent-red)]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {p.deadline}
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)]">{p.deadline}</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex w-32 items-center gap-2">
                      <ProgressBar
                        value={p.progress}
                        tone={
                          p.status === 'late'
                            ? 'red'
                            : p.progress >= 80
                            ? 'green'
                            : 'blue'
                        }
                      />
                      <span className="font-code text-[11px] font-semibold">
                        {p.progress}%
                      </span>
                    </div>
                  </td>
                  <td className="font-code px-4 py-3.5 text-xs font-semibold">
                    {formatCurrency(p.budget, currency)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge
                      tone={
                        p.status === 'active'
                          ? 'green'
                          : p.status === 'pending'
                          ? 'amber'
                          : p.status === 'late'
                          ? 'red'
                          : 'neutral'
                      }
                      label={
                        p.status === 'active'
                          ? 'Actif'
                          : p.status === 'pending'
                          ? 'En attente'
                          : p.status === 'late'
                          ? 'En retard'
                          : 'Livré'
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ''}
        subtitle={selected ? `${selected.code} · ${selected.clientName}` : ''}
      >
        {selected && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProject(selected);
              setSelected(null);
            }}
            className="space-y-4"
          >
            <FormField label={`Progression (${selected.progress}%)`}>
              <input
                type="range"
                min={0}
                max={100}
                value={selected.progress}
                onChange={(e) =>
                  setSelected({ ...selected, progress: Number(e.target.value) })
                }
                className="w-full accent-[var(--bg-invert)]"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Statut">
                <select
                  className={inputCls}
                  value={selected.status}
                  onChange={(e) =>
                    setSelected({
                      ...selected,
                      status: e.target.value as CrmProject['status'],
                    })
                  }
                >
                  <option value="active">Actif</option>
                  <option value="pending">En attente</option>
                  <option value="late">En retard</option>
                  <option value="done">Livré</option>
                </select>
              </FormField>
              <FormField label="Deadline">
                <input
                  className={inputCls}
                  value={selected.deadline}
                  onChange={(e) =>
                    setSelected({ ...selected, deadline: e.target.value })
                  }
                />
              </FormField>
            </div>

            <FormField label="Description & livrables">
              <textarea
                className={inputCls}
                rows={4}
                value={selected.description}
                onChange={(e) =>
                  setSelected({ ...selected, description: e.target.value })
                }
              />
            </FormField>

            <div className="hairline-t flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelected(null)}
              >
                Annuler
              </Button>
              <Button type="submit" size="sm">
                Mettre à jour
              </Button>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
};

const KANBAN_COLS: {
  id: KanbanColumn;
  label: string;
  bar: string;
  accent: string;
}[] = [
  { id: 'todo', label: 'À FAIRE', bar: 'border-l-[var(--accent-blue)]', accent: 'text-[var(--text-muted)]' },
  { id: 'doing', label: 'EN COURS', bar: 'border-l-[var(--accent-amber)]', accent: 'text-[var(--accent-amber)]' },
  { id: 'review', label: 'EN REVIEW', bar: 'border-l-[var(--accent-purple)]', accent: 'text-[var(--accent-purple)]' },
  { id: 'done', label: 'TERMINÉ', bar: 'border-l-[var(--accent-green)]', accent: 'text-[var(--accent-green)]' },
];

export const CrmTasksKanbanView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, moveKanbanTask, deleteKanbanTask } = useApp();
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  return (
    <div className="animate-view space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Glissez-déposez les cartes entre colonnes ou utilisez les flèches rapides.
        </p>
        <Button size="sm" onClick={onOpenCreate}>
          + Nouvelle Tâche
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KANBAN_COLS.map((col, colIdx) => {
          const tasks = crm.kanbanTasks.filter((t) => t.column === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragTaskId) {
                  moveKanbanTask(dragTaskId, col.id);
                  setDragTaskId(null);
                }
              }}
              className="surface-muted flex min-h-[420px] flex-col rounded-2xl p-3.5"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <span
                  className={`text-[11px] font-bold tracking-[0.14em] uppercase ${col.accent}`}
                >
                  {col.label} · {tasks.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => setDragTaskId(task.id)}
                    className={`surface-card group border-l-[3px] p-3.5 transition hover:border-[var(--border-strong)] ${
                      col.bar
                    } ${col.id === 'done' ? 'opacity-75' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {task.title}
                      </h4>
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] opacity-0 group-hover:opacity-100" />
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {task.clientName} · {task.assignee}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <ServiceTag label={task.service} />
                      <span
                        className={`text-[11px] font-semibold ${
                          task.priority === 'high'
                            ? 'text-[var(--accent-red)]'
                            : task.priority === 'med'
                            ? 'text-[var(--accent-amber)]'
                            : 'text-[var(--accent-green)]'
                        }`}
                      >
                        {task.priority === 'high'
                          ? 'Urgent'
                          : task.priority === 'med'
                          ? 'Moyen'
                          : 'Bas'}
                      </span>
                    </div>

                    <div className="hairline-t mt-3 flex items-center justify-between pt-2 text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {task.dueDate}
                      </span>
                      <div className="flex items-center gap-1">
                        {colIdx > 0 && (
                          <button
                            type="button"
                            title="Colonne précédente"
                            onClick={() =>
                              moveKanbanTask(task.id, KANBAN_COLS[colIdx - 1].id)
                            }
                            className="cursor-pointer rounded p-1 hover:bg-[var(--bg-surface-muted)]"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                        )}
                        {colIdx < KANBAN_COLS.length - 1 && (
                          <button
                            type="button"
                            title="Colonne suivante"
                            onClick={() =>
                              moveKanbanTask(task.id, KANBAN_COLS[colIdx + 1].id)
                            }
                            className="cursor-pointer rounded p-1 hover:bg-[var(--bg-surface-muted)]"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Supprimer"
                          onClick={() => deleteKanbanTask(task.id)}
                          className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-red)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
