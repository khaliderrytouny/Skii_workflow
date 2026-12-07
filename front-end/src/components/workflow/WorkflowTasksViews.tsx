import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FolderKanban,
  Link2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { WorkflowTask, WorkflowTaskStatus } from '../../types';
import {
  canValidateTask,
  DEPARTMENTS,
  formatDateFR,
  getMySpaces,
  getPendingValidations,
  getSpaceById,
  getUserDept,
  getUserName,
  getVisibleTasks,
  isManager,
  isTaskLate,
  TASK_STATUS_LABELS,
} from '../../utils/workflow';
import {
  Button,
  Card,
  EmptyState,
  FormField,
  inputCls,
  StatusBadge,
} from '../ui/Primitives';

const STATUS_TONE: Record<
  WorkflowTaskStatus,
  'blue' | 'amber' | 'red' | 'green' | 'purple' | 'neutral'
> = {
  todo: 'blue',
  doing: 'amber',
  review: 'purple',
  correction: 'red',
  blocked: 'red',
  done: 'green',
};

const renderLinks = (raw: string) => {
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <div className="mt-2.5 flex flex-wrap gap-2">
      {lines.map((line, idx) =>
        /^https?:\/\//i.test(line) ? (
          <a
            key={idx}
            href={line}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-blue-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-blue)] hover:underline"
          >
            <Link2 className="h-3 w-3" />
            {line.replace(/^https?:\/\//i, '').slice(0, 42)}
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <span
            key={idx}
            className="rounded-lg bg-[var(--bg-surface-muted)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
          >
            {line}
          </span>
        )
      )}
    </div>
  );
};

export const WorkflowTaskCard: React.FC<{
  task: WorkflowTask;
  showSpacesEditor?: boolean;
}> = ({ task, showSpacesEditor = false }) => {
  const {
    wf,
    currentUser,
    submitWorkflowTask,
    validateWorkflowTask,
    updateTaskSpaces,
    notify,
  } = useApp();

  const [links, setLinks] = useState(task.links);
  const [note, setNote] = useState(task.note);
  const [os, setOs] = useState<WorkflowTaskStatus>(
    task.st === 'review' || task.st === 'done' || task.st === 'correction'
      ? 'doing'
      : task.st
  );
  const [sendReview, setSendReview] = useState(task.st === 'review');
  const [feedback, setFeedback] = useState('');
  const [decision, setDecision] = useState<'done' | 'correction'>('done');
  const [spacesOpen, setSpacesOpen] = useState(false);
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>(task.sp);

  if (!wf || !currentUser) return null;

  const isTeam = currentUser.role === 'team';
  const canVal = canValidateTask(wf, currentUser, task);
  const late = isTaskLate(task);
  const mgr = isManager(currentUser);
  const mySpaces = getMySpaces(wf, currentUser);

  const taskSpaceNames = task.sp
    .map((sid) => getSpaceById(wf, sid))
    .filter((s) => s && s.on === 1 && (mgr || s.m.includes(currentUser.id)))
    .map((s) => s!.name);

  const handleCollabSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitWorkflowTask({
        id: task.id,
        links,
        note,
        review: sendReview,
        status: os,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await validateWorkflowTask({
        id: task.id,
        status: decision,
        feedback,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  const handleSaveSpaces = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateTaskSpaces(task.id, selectedSpaces);
      setSpacesOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <Card className="transition hover:border-[var(--border-strong)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[15px] font-semibold text-[var(--text-primary)]">
              {task.title}
            </h4>
            {late && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-red-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent-red)]">
                <AlertCircle className="h-3 w-3" />
                En retard
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-secondary)]">
              {getUserName(wf, task.uid)}
            </span>
            <span>·</span>
            <span>{getUserDept(wf, task.uid) || 'Direction'}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Échéance {formatDateFR(task.due)}
            </span>
            {taskSpaceNames.length > 0 && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <FolderKanban className="h-3 w-3" />
                  {taskSpaceNames.join(' / ')}
                </span>
              </>
            )}
          </div>
        </div>
        <StatusBadge tone={STATUS_TONE[task.st]} label={TASK_STATUS_LABELS[task.st]} />
      </div>

      {task.detail && (
        <p className="mt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {task.detail}
        </p>
      )}

      {isTeam && task.st !== 'done' ? (
        <form onSubmit={handleCollabSubmit} className="hairline-t mt-4 space-y-3 pt-4">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField label="Liens Drive ou externes">
              <textarea
                className={inputCls}
                rows={2}
                value={links}
                onChange={(e) => setLinks(e.target.value)}
                placeholder="https://drive.google.com/..."
              />
            </FormField>
            <FormField label="Remarques / blocages">
              <textarea
                className={inputCls}
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Avancement, point de blocage..."
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={sendReview}
                  onChange={(e) => setSendReview(e.target.checked)}
                  className="h-4 w-4 accent-[var(--bg-invert)]"
                />
                Tâche terminée, à valider
              </label>
              {!sendReview && (
                <select
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  value={os}
                  onChange={(e) => setOs(e.target.value as WorkflowTaskStatus)}
                >
                  <option value="todo">À faire</option>
                  <option value="doing">En cours</option>
                  <option value="blocked">Bloquée</option>
                </select>
              )}
            </div>
            <Button type="submit" size="sm">
              Enregistrer
            </Button>
          </div>
        </form>
      ) : (
        <>
          {renderLinks(task.links)}
          {task.note && (
            <p className="mt-2.5 whitespace-pre-wrap rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Note : </strong>
              {task.note}
            </p>
          )}
        </>
      )}

      {task.fb && (
        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Retour validation : </strong>
          {task.fb}
        </div>
      )}

      {canVal && (
        <form onSubmit={handleValidate} className="hairline-t mt-4 space-y-3 pt-4">
          <FormField label="Retour / feedback">
            <textarea
              className={inputCls}
              rows={2}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Commentaire de validation ou consignes de correction..."
            />
          </FormField>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              value={decision}
              onChange={(e) => setDecision(e.target.value as 'done' | 'correction')}
            >
              <option value="done">Valider l’action</option>
              <option value="correction">À corriger</option>
            </select>
            <Button type="submit" size="sm">
              Confirmer la décision
            </Button>
          </div>
        </form>
      )}

      {showSpacesEditor && mgr && mySpaces.length > 0 && (
        <div className="hairline-t mt-4 pt-3">
          <button
            type="button"
            onClick={() => setSpacesOpen((v) => !v)}
            className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition ${spacesOpen ? 'rotate-180' : ''}`}
            />
            Associer aux projets / groupes
          </button>
          {spacesOpen && (
            <form onSubmit={handleSaveSpaces} className="mt-3 space-y-3">
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {mySpaces.map((sp) => {
                  const checked = selectedSpaces.includes(sp.id);
                  return (
                    <label
                      key={sp.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedSpaces((prev) =>
                            checked ? prev.filter((x) => x !== sp.id) : [...prev, sp.id]
                          )
                        }
                      />
                      <span className="truncate">
                        {sp.kind === 'project' ? 'Projet' : 'Groupe'} · {sp.name}
                      </span>
                    </label>
                  );
                })}
              </div>
              <Button type="submit" variant="outline" size="sm">
                Enregistrer les associations
              </Button>
            </form>
          )}
        </div>
      )}
    </Card>
  );
};

export const WorkflowTasksPage: React.FC<{ onOpenModal: () => void }> = ({
  onOpenModal,
}) => {
  const { wf, currentUser, weekISO, taskFilter, setTaskFilter } = useApp();
  if (!wf || !currentUser) return null;

  const mgr = isManager(currentUser);
  const mySpaces = getMySpaces(wf, currentUser);
  const allTasks = getVisibleTasks(wf, currentUser, weekISO);

  const filteredTasks = mgr
    ? allTasks.filter((t) => {
        if (taskFilter.dept && taskFilter.dept !== '') {
          if (getUserDept(wf, t.uid) !== DEPARTMENTS[Number(taskFilter.dept)]) {
            return false;
          }
        }
        if (taskFilter.space && taskFilter.space !== '') {
          if (!t.sp.includes(Number(taskFilter.space))) return false;
        }
        if (taskFilter.kind && taskFilter.kind !== '') {
          const matchesKind = t.sp.some((sid) => {
            const sp = getSpaceById(wf, sid);
            return sp && sp.on === 1 && sp.kind === taskFilter.kind;
          });
          if (!matchesKind) return false;
        }
        return true;
      })
    : allTasks;

  const countStatus = (s: WorkflowTaskStatus) =>
    filteredTasks.filter((t) => t.st === s).length;

  return (
    <div className="space-y-5">
      {mgr && (
        <>
          <Card>
            <div className="grid gap-3 md:grid-cols-3">
              <FormField label="Pôle">
                <select
                  className={inputCls}
                  value={taskFilter.dept ?? ''}
                  onChange={(e) =>
                    setTaskFilter((f) => ({ ...f, dept: e.target.value }))
                  }
                >
                  <option value="">Tous les pôles</option>
                  {DEPARTMENTS.map((d, i) => (
                    <option key={d} value={String(i)}>
                      {d}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Type d’espace">
                <select
                  className={inputCls}
                  value={taskFilter.kind ?? ''}
                  onChange={(e) =>
                    setTaskFilter((f) => ({ ...f, kind: e.target.value }))
                  }
                >
                  <option value="">Projets & groupes</option>
                  <option value="project">Projets</option>
                  <option value="group">Groupes</option>
                </select>
              </FormField>
              <FormField label="Espace">
                <select
                  className={inputCls}
                  value={taskFilter.space ?? ''}
                  onChange={(e) =>
                    setTaskFilter((f) => ({ ...f, space: e.target.value }))
                  }
                >
                  <option value="">Tous les espaces</option>
                  {mySpaces.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.kind === 'project' ? 'Projet' : 'Groupe'} · {s.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Actions', val: filteredTasks.length, color: 'border-t-[var(--accent-blue)]' },
              { label: 'Validées', val: countStatus('done'), color: 'border-t-[var(--accent-green)]' },
              { label: 'À valider', val: countStatus('review'), color: 'border-t-[var(--accent-amber)]' },
              { label: 'Bloquées', val: countStatus('blocked'), color: 'border-t-[var(--accent-red)]' },
            ].map((b) => (
              <div
                key={b.label}
                className={`surface-card border-t-[3px] p-4 ${b.color}`}
              >
                <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  {b.label}
                </div>
                <div className="font-editorial mt-1 text-2xl font-bold">{b.val}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {filteredTasks.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="Aucune action pour cette semaine"
            description="Attribuez une action clé ou générez les récurrences hebdomadaires."
            action={
              mgr ? (
                <Button size="sm" onClick={onOpenModal}>
                  + Attribuer une action clé
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((t) => (
            <WorkflowTaskCard key={t.id} task={t} showSpacesEditor={mgr} />
          ))}
        </div>
      )}
    </div>
  );
};

export const WorkflowReviewPage: React.FC = () => {
  const { wf, currentUser, weekISO } = useApp();
  if (!wf || !currentUser) return null;

  const pending = getPendingValidations(wf, currentUser, weekISO);

  return (
    <div className="space-y-4">
      <div className="surface-muted rounded-xl px-4 py-3 text-xs text-[var(--text-secondary)]">
        Périmètre de validation :{' '}
        <strong className="text-[var(--text-primary)]">
          {currentUser.role === 'ceo'
            ? 'CEO — Pôle Développement'
            : 'RO — Pôles Social Media, Blog & SEO, Infographie, Audiovisuel'}
        </strong>
      </div>

      {pending.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="Aucune validation à traiter"
            description="Toutes les actions soumises dans votre périmètre ont été traitées."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {pending.map((t) => (
            <WorkflowTaskCard key={t.id} task={t} />
          ))}
        </div>
      )}
    </div>
  );
};
