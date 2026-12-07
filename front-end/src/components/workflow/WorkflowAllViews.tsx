import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  HardDrive,
  Link2,
  Lock,
  MessageSquare,
  Plus,
  Repeat,
  Shield,
  Target,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { WorkflowUser } from '../../types';
import {
  addDaysISO,
  DEPARTMENTS,
  formatDateFR,
  getActiveCollaborators,
  getActiveSpaceMembers,
  getInitials,
  getMySpaces,
  getPendingValidations,
  getSpaceById,
  getUserDept,
  getUserName,
  getVisibleResources,
  getVisibleTasks,
  isManager,
  isTaskLate,
  ROLE_LABELS,
  TASK_STATUS_LABELS,
} from '../../utils/workflow';
import {
  Button,
  Card,
  EmptyState,
  FormField,
  inputCls,
  KpiCard,
  ProgressBar,
  StatusBadge,
} from '../ui/Primitives';
import { WorkflowReviewPage, WorkflowTasksPage } from './WorkflowTasksViews';

export type WorkflowModalIntent =
  | { type: 'msg' }
  | { type: 'user' }
  | { type: 'edit'; user: WorkflowUser }
  | { type: 'reset'; user: WorkflowUser }
  | { type: 'space'; kind: 'project' | 'group'; spaceId?: number }
  | { type: 'res' }
  | { type: 'task' }
  | { type: 'tpl' }
  | null;

export const WeekNavigator: React.FC = () => {
  const { weekISO, shiftWeek } = useApp();
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => shiftWeek(-7)}>
          <ChevronLeft className="h-3.5 w-3.5" />
          Précédente
        </Button>
        <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--bg-surface-muted)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
          <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          {formatDateFR(weekISO)} — {formatDateFR(addDaysISO(weekISO, 4))}
        </div>
        <Button variant="outline" size="sm" onClick={() => shiftWeek(7)}>
          Suivante
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
      <Button variant="ghost" size="sm" onClick={() => shiftWeek(0)}>
        Aujourd’hui
      </Button>
    </div>
  );
};

export const WorkflowRouter: React.FC<{
  onOpenWfModal: (intent: WorkflowModalIntent) => void;
}> = ({ onOpenWfModal }) => {
  const { currentPage } = useApp();

  return (
    <div className="animate-view">
      {currentPage !== 'wf-account' && <WeekNavigator />}
      {currentPage === 'wf-dashboard' && (
        <WorkflowDashboardView onOpenWfModal={onOpenWfModal} />
      )}
      {currentPage === 'wf-messages' && <WorkflowMessagesView />}
      {currentPage === 'wf-team' && <WorkflowTeamView />}
      {currentPage === 'wf-goals' && <WorkflowGoalsView />}
      {currentPage === 'wf-tasks' && (
        <WorkflowTasksPage onOpenModal={() => onOpenWfModal({ type: 'task' })} />
      )}
      {currentPage === 'wf-recurring' && <WorkflowRecurringView />}
      {currentPage === 'wf-projects' && (
        <WorkflowSpacesView kind="project" onOpenWfModal={onOpenWfModal} />
      )}
      {currentPage === 'wf-groups' && (
        <WorkflowSpacesView kind="group" onOpenWfModal={onOpenWfModal} />
      )}
      {currentPage === 'wf-review' && <WorkflowReviewPage />}
      {currentPage === 'wf-drive' && <WorkflowDriveView />}
      {currentPage === 'wf-admin' && (
        <WorkflowAdminView onOpenWfModal={onOpenWfModal} />
      )}
      {currentPage === 'wf-private' && <WorkflowPrivateView />}
      {currentPage === 'wf-reports' && <WorkflowReportsView />}
      {currentPage === 'wf-account' && <WorkflowAccountView />}
    </div>
  );
};

const WorkflowDashboardView: React.FC<{
  onOpenWfModal: (intent: WorkflowModalIntent) => void;
}> = ({ onOpenWfModal }) => {
  const { wf, currentUser, weekISO, setCurrentPage } = useApp();
  if (!wf || !currentUser) return null;

  const mgr = isManager(currentUser);
  const tasks = getVisibleTasks(wf, currentUser, weekISO);
  const doneCount = tasks.filter((t) => t.st === 'done').length;
  const blockedCount = tasks.filter((t) => t.st === 'blocked').length;
  const lateCount = tasks.filter(isTaskLate).length;
  const pendingVal = getPendingValidations(wf, currentUser, weekISO);
  const msgs = wf.msgs
    .filter((m) => m.w === weekISO && (mgr || m.rec.includes(currentUser.id)))
    .sort((a, b) => b.id - a.id);
  const collabs = getActiveCollaborators(wf);
  const mySpaces = getMySpaces(wf, currentUser);
  const firstName = currentUser.name.split(' ')[0];
  const globalGoal = wf.goals[`${weekISO}|Global`] || '';
  const deptGoal = currentUser.dept
    ? wf.goals[`${weekISO}|${currentUser.dept}`] || ''
    : '';

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[10.5px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              Bonjour {firstName},
            </div>
            <h2 className="font-editorial mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {currentUser.role === 'ceo'
                ? 'Votre tableau de bord stratégique.'
                : mgr
                ? 'Votre tableau de bord opérationnel.'
                : 'Votre espace de travail hebdomadaire.'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {mgr
                ? 'Centralisez les communications, coordonnez les pôles et suivez les validations clés.'
                : 'Retrouvez les communications, objectifs et actions prioritaires de votre semaine.'}
            </p>
          </div>
          {mgr && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onOpenWfModal({ type: 'msg' })}>
                <Plus className="h-3.5 w-3.5" />
                Communication
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenWfModal({ type: 'user' })}
              >
                + Compte
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenWfModal({ type: 'space', kind: 'group' })}
              >
                + Groupe
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage('wf-drive')}
              >
                Drive interne
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {mgr ? (
          <>
            <KpiCard
              accent="green"
              label="Effectif actif"
              value={collabs.length}
              sub={`${new Set(collabs.map((u) => u.dept)).size} pôle(s) actifs`}
              icon={<Users className="h-4 w-4" />}
              onClick={() => setCurrentPage('wf-team')}
            />
            <KpiCard
              accent="blue"
              label="Communications"
              value={msgs.length}
              sub="Publiées cette semaine"
              icon={<MessageSquare className="h-4 w-4" />}
              onClick={() => setCurrentPage('wf-messages')}
            />
            <KpiCard
              accent="purple"
              label="Actions clés"
              value={tasks.length}
              sub={`${doneCount} validée(s)`}
              icon={<Target className="h-4 w-4" />}
              onClick={() => setCurrentPage('wf-tasks')}
            />
            <KpiCard
              accent="amber"
              label="Validations à traiter"
              value={pendingVal.length}
              sub={`${tasks.filter((t) => t.st === 'review').length} en attente au total`}
              icon={<Shield className="h-4 w-4" />}
              onClick={() => setCurrentPage('wf-review')}
            />
          </>
        ) : (
          <>
            <KpiCard
              accent="green"
              label="Communications reçues"
              value={msgs.length}
              sub="Sur la semaine"
              onClick={() => setCurrentPage('wf-messages')}
            />
            <KpiCard
              accent="blue"
              label="Mes actions"
              value={tasks.length}
              sub={`${doneCount} validée(s)`}
              onClick={() => setCurrentPage('wf-tasks')}
            />
            <KpiCard
              accent="purple"
              label="À valider"
              value={tasks.filter((t) => t.st === 'review').length}
              sub="En attente de retour"
              onClick={() => setCurrentPage('wf-tasks')}
            />
            <KpiCard
              accent="amber"
              label="Mes projets"
              value={mySpaces.filter((s) => s.kind === 'project').length}
              sub="Espaces actifs"
              onClick={() => setCurrentPage('wf-projects')}
            />
          </>
        )}
      </div>

      {/* 3-col summaries */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          title="Communications récentes"
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('wf-messages')}
              className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Voir tout →
            </button>
          }
        >
          {msgs.length === 0 ? (
            <p className="py-4 text-xs text-[var(--text-muted)]">
              Aucune communication cette semaine.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {msgs.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCurrentPage('wf-messages')}
                  className="block w-full cursor-pointer py-3 text-left first:pt-0 last:pb-0 hover:opacity-80"
                >
                  <div className="text-[13px] font-medium text-[var(--text-primary)]">
                    {m.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {mgr ? `${m.aud} · ` : ''}
                    {m.at}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        {mgr ? (
          <Card
            title="Effectif par pôle"
            subtitle="Collaborateurs actifs hors direction"
            action={
              <button
                type="button"
                onClick={() => setCurrentPage('wf-team')}
                className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Voir →
              </button>
            }
          >
            <div className="divide-y divide-[var(--border-subtle)]">
              {DEPARTMENTS.map((dept, i) => {
                const n = collabs.filter((u) => u.dept === dept).length;
                const dTasks = tasks.filter((t) => getUserDept(wf, t.uid) === dept);
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setCurrentPage('wf-tasks', { dept: String(i) })}
                    className="flex w-full cursor-pointer items-center justify-between py-2.5 text-left first:pt-0 last:pb-0 hover:opacity-80"
                  >
                    <div>
                      <div className="text-[13px] font-medium">{dept}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {dTasks.filter((x) => x.st === 'done').length} / {dTasks.length}{' '}
                        actions validées
                      </div>
                    </div>
                    <span className="font-code rounded-lg bg-[var(--bg-surface-muted)] px-2.5 py-1 text-xs font-bold">
                      {n}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        ) : (
          <Card
            title="Mes actions clés"
            action={
              <button
                type="button"
                onClick={() => setCurrentPage('wf-tasks')}
                className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Voir →
              </button>
            }
          >
            {tasks.length === 0 ? (
              <p className="py-4 text-xs text-[var(--text-muted)]">
                Aucune action attribuée cette semaine.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {tasks.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCurrentPage('wf-tasks')}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 py-2.5 text-left first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium">{t.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {formatDateFR(t.due)}
                      </div>
                    </div>
                    <StatusBadge
                      tone={t.st === 'done' ? 'green' : t.st === 'review' ? 'purple' : 'amber'}
                      label={TASK_STATUS_LABELS[t.st]}
                    />
                  </button>
                ))}
              </div>
            )}
          </Card>
        )}

        <Card
          title={mgr ? 'Orientations de la semaine' : 'Mon objectif'}
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('wf-goals')}
              className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Voir →
            </button>
          }
        >
          <div className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            {mgr ? 'Objectif global' : currentUser.dept || 'Pôle'}
          </div>
          <p className="mt-1.5 whitespace-pre-wrap text-[13px] font-medium text-[var(--text-primary)]">
            {(mgr ? globalGoal : deptGoal) || 'À définir.'}
          </p>

          {mgr ? (
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs text-[var(--text-muted)]">
                <span>Actions validées</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {doneCount} / {tasks.length}
                </span>
              </div>
              <ProgressBar
                value={tasks.length ? (doneCount / tasks.length) * 100 : 0}
                tone="green"
              />
              <div className="pt-1 text-xs text-[var(--text-muted)]">
                Bloquées : <strong className="text-[var(--text-primary)]">{blockedCount}</strong> ·
                Échéance dépassée :{' '}
                <strong className="text-[var(--accent-red)]">{lateCount}</strong>
              </div>
            </div>
          ) : (
            <div className="hairline-t mt-4 pt-3">
              <div className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Objectif global
              </div>
              <p className="mt-1 whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
                {globalGoal || 'Non renseigné'}
              </p>
            </div>
          )}
        </Card>
      </div>

      {mgr && (
        <Card
          title="Validations à traiter"
          action={
            <button
              type="button"
              onClick={() => setCurrentPage('wf-review')}
              className="cursor-pointer text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Voir tout →
            </button>
          }
        >
          {pendingVal.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Aucune validation à traiter pour votre rôle.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {pendingVal.slice(0, 5).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCurrentPage('wf-review')}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 py-2.5 text-left first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="text-[13px] font-medium">{t.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {getUserName(wf, t.uid)} · {getUserDept(wf, t.uid)}
                    </div>
                  </div>
                  <StatusBadge tone="purple" label="À valider" />
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Spaces Grid */}
      <div>
        <h3 className="font-editorial mb-3 text-lg font-bold text-[var(--text-primary)]">
          Projets & groupes
        </h3>
        {mySpaces.length === 0 ? (
          <Card>
            <p className="text-xs text-[var(--text-muted)]">Aucun projet ou groupe actif.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {mySpaces.slice(0, 8).map((s) => {
              const sTasks = tasks.filter((t) => t.sp.includes(s.id));
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentPage('wf-tasks', { space: String(s.id) })}
                  className="surface-card cursor-pointer p-5 text-center transition hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
                >
                  <div className="font-editorial mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-invert)] text-lg font-bold text-[var(--text-invert)]">
                    {s.kind === 'project' ? 'P' : 'G'}
                  </div>
                  <div className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                    {s.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {s.kind === 'project' ? 'Projet' : 'Groupe'}
                  </div>
                  <div className="mt-4 flex justify-center gap-5 text-xs text-[var(--text-muted)]">
                    <div>
                      <strong className="block text-sm font-bold text-[var(--text-primary)]">
                        {getActiveSpaceMembers(wf, s).length}
                      </strong>
                      membres
                    </div>
                    <div>
                      <strong className="block text-sm font-bold text-[var(--text-primary)]">
                        {sTasks.filter((x) => x.st === 'done').length}/{sTasks.length}
                      </strong>
                      validées
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const WorkflowMessagesView: React.FC = () => {
  const { wf, currentUser, weekISO, replyToMessage, notify } = useApp();
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  if (!wf || !currentUser) return null;
  const mgr = isManager(currentUser);
  const msgs = wf.msgs
    .filter((m) => m.w === weekISO && (mgr || m.rec.includes(currentUser.id)))
    .sort((a, b) => b.id - a.id);

  const handleReply = async (e: React.FormEvent, mid: number) => {
    e.preventDefault();
    try {
      await replyToMessage(mid, replyText[mid] ?? '');
      setReplyText((prev) => ({ ...prev, [mid]: '' }));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <Card
      title={`Communications · ${msgs.length}`}
      subtitle="Publication unique, destinataires dédupliqués et figés à l’envoi"
    >
      {msgs.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="Aucune communication cette semaine"
        />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {msgs.map((m) => (
            <details key={m.id} open={!mgr} className="py-4 first:pt-0 last:pb-0">
              <summary className="cursor-pointer list-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {m.title}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{m.at}</span>
                </div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">
                  {mgr ? `${m.aud} · ${m.rec.length} destinataire(s) · ` : ''}
                  Par {getUserName(wf, m.from)}
                </div>
              </summary>

              <div className="mt-3 space-y-3 pl-1">
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {m.body}
                </p>
                {m.links && (
                  <div className="flex flex-wrap gap-2">
                    {m.links
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .map((l, i) =>
                        /^https?:\/\//i.test(l) ? (
                          <a
                            key={i}
                            href={l}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-blue-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-blue)] hover:underline"
                          >
                            <Link2 className="h-3 w-3" />
                            {l}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span key={i} className="text-xs text-[var(--text-muted)]">
                            {l}
                          </span>
                        )
                      )}
                  </div>
                )}

                {!mgr && (
                  <div className="space-y-2 pt-2">
                    {wf.replies
                      .filter((r) => r.mid === m.id && r.uid === currentUser.id)
                      .map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                        >
                          {r.body}{' '}
                          <span className="ml-2 text-[10px] text-[var(--text-muted)]">
                            {r.at}
                          </span>
                        </div>
                      ))}
                    <form
                      onSubmit={(e) => handleReply(e, m.id)}
                      className="flex flex-col gap-2 sm:flex-row"
                    >
                      <input
                        className={inputCls}
                        placeholder="Réponse privée au responsable opérationnel…"
                        value={replyText[m.id] ?? ''}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [m.id]: e.target.value }))
                        }
                      />
                      <Button type="submit" size="sm">
                        Envoyer
                      </Button>
                    </form>
                  </div>
                )}

                {currentUser.role === 'ro' && (
                  <div className="space-y-1.5 pt-2">
                    {wf.replies
                      .filter((r) => r.mid === m.id)
                      .map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-xs"
                        >
                          <strong>{getUserName(wf, r.uid)} :</strong> {r.body}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </Card>
  );
};

const WorkflowTeamView: React.FC = () => {
  const { wf } = useApp();
  if (!wf) return null;

  const collabs = getActiveCollaborators(wf);
  const leaders = wf.users.filter((u) => u.role !== 'team' && u.on === 1);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Effectif actif"
          subtitle={`Collaborateurs actifs hors CEO et RO : ${collabs.length}`}
        >
          <div className="space-y-3">
            {DEPARTMENTS.map((dept) => {
              const count = collabs.filter((u) => u.dept === dept).length;
              return (
                <div key={dept} className="flex items-center gap-4">
                  <span className="w-32 text-xs font-medium text-[var(--text-primary)]">
                    {dept}
                  </span>
                  <div className="flex-1">
                    <ProgressBar
                      value={collabs.length ? (count / collabs.length) * 100 : 0}
                      tone="green"
                    />
                  </div>
                  <span className="font-code w-8 text-right text-xs font-bold">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Direction">
          <div className="divide-y divide-[var(--border-subtle)]">
            {leaders.map((u) => (
              <div key={u.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="text-[13px] font-semibold">{u.name}</div>
                <div className="text-xs text-[var(--text-muted)]">{ROLE_LABELS[u.role]}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Collaborateurs" noPadding>
        {collabs.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Aucun collaborateur créé" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="hairline-b text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-5 py-3">Collaborateur</th>
                  <th className="px-5 py-3">Pôle</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Espaces</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {collabs.map((u) => {
                  const spaces = wf.spaces
                    .filter((s) => s.on === 1 && s.m.includes(u.id))
                    .map((s) => s.name)
                    .join(', ');
                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-surface-hover)]">
                      <td className="px-5 py-3.5 font-semibold">{u.name}</td>
                      <td className="px-5 py-3.5">{u.dept}</td>
                      <td className="px-5 py-3.5 text-[var(--text-muted)]">{u.email}</td>
                      <td className="px-5 py-3.5 text-[var(--text-muted)]">
                        {spaces || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

const WorkflowGoalsView: React.FC = () => {
  const { wf, currentUser, weekISO, saveGoal } = useApp();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (!wf || !currentUser) return null;
  const mgr = isManager(currentUser);
  const depts = mgr
    ? ['Global', ...DEPARTMENTS]
    : ['Global', ...(currentUser.dept ? [currentUser.dept] : [])];

  return (
    <Card title="Objectifs de la semaine" subtitle="Définis par semaine et par pôle">
      <div className="space-y-5">
        {depts.map((d) => {
          const val = drafts[`${weekISO}|${d}`] ?? wf.goals[`${weekISO}|${d}`] ?? '';
          return mgr ? (
            <form
              key={d}
              onSubmit={(e) => {
                e.preventDefault();
                saveGoal(d, val);
              }}
              className="hairline-b space-y-2 pb-5 last:border-b-0 last:pb-0"
            >
              <FormField label={d}>
                <textarea
                  className={inputCls}
                  rows={2}
                  value={val}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [`${weekISO}|${d}`]: e.target.value,
                    }))
                  }
                />
              </FormField>
              <Button type="submit" size="sm">
                Enregistrer
              </Button>
            </form>
          ) : (
            <div key={d} className="hairline-b pb-4 last:border-b-0 last:pb-0">
              <div className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                {d}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--text-primary)]">
                {wf.goals[`${weekISO}|${d}`] || 'Objectif à définir'}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

const WorkflowRecurringView: React.FC = () => {
  const { wf, generateWeeklyTasks, disableTemplate } = useApp();
  if (!wf) return null;
  const activeTemplates = wf.tpl.filter((t) => t.on === 1);

  return (
    <Card
      title="Modèles d’actions régulières"
      subtitle="Une génération par semaine et par modèle"
      action={
        <Button size="sm" onClick={generateWeeklyTasks}>
          <Repeat className="h-3.5 w-3.5" />
          Générer cette semaine
        </Button>
      }
    >
      {activeTemplates.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-5 w-5" />}
          title="Aucun modèle récurrent actif"
        />
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {activeTemplates.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div>
                <div className="text-[13px] font-semibold">{t.title}</div>
                <div className="text-xs text-[var(--text-muted)]">
                  {t.detail} · {getUserName(wf, t.uid)}
                  {t.sp.length > 0 &&
                    ` · ${t.sp
                      .map((sid) => getSpaceById(wf, sid)?.name)
                      .filter(Boolean)
                      .join(', ')}`}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => disableTemplate(t.id)}
              >
                Désactiver
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

const WorkflowSpacesView: React.FC<{
  kind: 'project' | 'group';
  onOpenWfModal: (intent: WorkflowModalIntent) => void;
}> = ({ kind, onOpenWfModal }) => {
  const { wf, currentUser, setCurrentPage } = useApp();
  if (!wf || !currentUser) return null;
  const mgr = isManager(currentUser);
  const spaces = wf.spaces.filter(
    (s) => s.on === 1 && s.kind === kind && (mgr || s.m.includes(currentUser.id))
  );

  if (spaces.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title={`Aucun ${kind === 'project' ? 'projet' : 'groupe'} disponible`}
        />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {spaces.map((s) => {
        const members = getActiveSpaceMembers(wf, s);
        return (
          <Card
            key={s.id}
            title={s.name}
            subtitle={`${members.length} membre(s) : ${
              members.map((id) => getUserName(wf, id)).join(', ') || '—'
            }`}
            action={
              <div className="flex gap-2">
                {mgr && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onOpenWfModal({ type: 'space', kind, spaceId: s.id })
                    }
                  >
                    Modifier
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => setCurrentPage('wf-tasks', { space: String(s.id) })}
                >
                  Actions
                </Button>
              </div>
            }
          >
            <p className="whitespace-pre-wrap text-[13px] text-[var(--text-secondary)]">
              {s.desc || 'Sans description.'}
            </p>
          </Card>
        );
      })}
    </div>
  );
};

const WorkflowDriveView: React.FC = () => {
  const { wf, currentUser, disableResource } = useApp();
  if (!wf || !currentUser) return null;
  const mgr = isManager(currentUser);
  const list = getVisibleResources(wf, currentUser);

  if (list.length === 0) {
    return (
      <Card
        title="Bibliothèque interne"
        subtitle="Liens vers Google Drive : les autorisations Google restent indépendantes"
      >
        <EmptyState
          icon={<HardDrive className="h-5 w-5" />}
          title="Aucune ressource disponible"
        />
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((r) => {
        const visLabel =
          r.vis === 'all'
            ? 'Toutes les équipes'
            : r.vis.startsWith('dept:')
            ? r.vis.slice(5)
            : getSpaceById(wf, Number(r.vis.slice(6)))?.name ?? 'Espace';

        return (
          <Card key={r.id}>
            <div className="flex items-start justify-between gap-2">
              <span className="rounded-md bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                {r.cat}
              </span>
              {mgr && (
                <button
                  type="button"
                  onClick={() => disableResource(r.id)}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--accent-red-soft)] hover:text-[var(--accent-red)]"
                  title="Retirer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <h4 className="mt-3 text-[14px] font-semibold text-[var(--text-primary)]">
              {r.title}
            </h4>
            <p className="mt-1 whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
              {r.desc}
            </p>
            <div className="mt-2 text-[11px] text-[var(--text-muted)]">
              Visibilité : {visLabel}
            </div>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-blue)] hover:underline"
            >
              Ouvrir la ressource
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Card>
        );
      })}
    </div>
  );
};

const WorkflowPrivateView: React.FC = () => {
  const { wf, currentUser, sendPrivateMessage, notify } = useApp();
  const collabs = wf ? getActiveCollaborators(wf) : [];
  const [personId, setPersonId] = useState<number>(() => collabs[0]?.id ?? 0);
  const [body, setBody] = useState('');

  if (!wf || !currentUser) return null;
  const mgr = isManager(currentUser);
  const list = wf.priv
    .filter((p) => mgr || p.uid === currentUser.id)
    .sort((a, b) => b.id - a.id);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendPrivateMessage(personId, body);
      setBody('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <Card
      title="Messages privés"
      subtitle="Échanges uniquement entre le collaborateur et le Responsable opérationnel"
    >
      <form onSubmit={handleSend} className="space-y-3">
        {mgr && (
          <FormField label="Collaborateur">
            <select
              className={inputCls}
              value={personId}
              onChange={(e) => setPersonId(Number(e.target.value))}
            >
              {collabs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.dept}
                </option>
              ))}
            </select>
          </FormField>
        )}
        <FormField label="Message">
          <textarea
            className={inputCls}
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Votre message privé…"
            required
          />
        </FormField>
        <Button type="submit" size="sm">
          Envoyer
        </Button>
      </form>

      <div className="hairline-t mt-6 divide-y divide-[var(--border-subtle)] pt-4">
        {list.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Aucun message privé.</p>
        ) : (
          list.map((m) => (
            <div key={m.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between text-xs">
                <strong className="text-[var(--text-primary)]">
                  {getUserName(wf, m.from)} →{' '}
                  {m.from === m.uid
                    ? 'Responsable opérationnel'
                    : getUserName(wf, m.uid)}
                </strong>
                <span className="text-[11px] text-[var(--text-muted)]">{m.at}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--text-secondary)]">
                {m.body}
              </p>
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

const WorkflowReportsView: React.FC = () => {
  const { wf, currentUser, weekISO, saveWeeklyRemark } = useApp();
  const [body, setBody] = useState('');

  React.useEffect(() => {
    if (wf && currentUser) {
      setBody(wf.rem[`${weekISO}|${currentUser.id}`] ?? '');
    }
  }, [wf, currentUser, weekISO]);

  if (!wf || !currentUser) return null;

  if (currentUser.role === 'team') {
    return (
      <Card title="Mon analyse de la semaine">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveWeeklyRemark(body);
          }}
          className="space-y-3"
        >
          <FormField label="Remarques et suggestions">
            <textarea
              className={inputCls}
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Bilan personnel, difficultés rencontrées, suggestions…"
            />
          </FormField>
          <Button type="submit" size="sm">
            Enregistrer
          </Button>
        </form>
      </Card>
    );
  }

  const remarks = Object.entries(wf.rem).filter(([k]) =>
    k.startsWith(`${weekISO}|`)
  );
  return (
    <Card title="Analyses des collaborateurs">
      {remarks.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          Aucune analyse enregistrée cette semaine.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {remarks.map(([k, txt]) => (
            <div key={k} className="py-3 first:pt-0 last:pb-0">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {getUserName(wf, Number(k.split('|')[1]))}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[13px] text-[var(--text-secondary)]">
                {txt}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

const WorkflowAdminView: React.FC<{
  onOpenWfModal: (intent: WorkflowModalIntent) => void;
}> = ({ onOpenWfModal }) => {
  const { wf, currentUser } = useApp();
  if (!wf || !currentUser) return null;

  const visibleUsers = wf.users.filter(
    (u) => currentUser.role === 'ceo' || u.role === 'team'
  );
  const canEdit = (target: WorkflowUser) =>
    target.id !== currentUser.id &&
    ((currentUser.role === 'ceo' && target.role !== 'ceo') ||
      (currentUser.role === 'ro' && target.role === 'team'));

  return (
    <Card
      title="Comptes & accès"
      subtitle="Le CEO gère la direction ; le RO gère les collaborateurs"
      noPadding
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="hairline-b text-[10px] tracking-wider text-[var(--text-muted)] uppercase">
            <tr>
              <th className="px-5 py-3">Nom</th>
              <th className="px-5 py-3">Rôle</th>
              <th className="px-5 py-3">Pôle</th>
              <th className="px-5 py-3">Accès</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {visibleUsers.map((u) => (
              <tr key={u.id} className="hover:bg-[var(--bg-surface-hover)]">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface-muted)] text-[11px] font-bold">
                      {getInitials(u.name)}
                    </div>
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {u.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {u.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">{ROLE_LABELS[u.role].split(' — ')[0]}</td>
                <td className="px-5 py-3.5">{u.dept || '—'}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge
                    tone={u.on === 1 ? 'green' : 'red'}
                    label={u.on === 1 ? 'Actif' : 'Désactivé'}
                  />
                </td>
                <td className="px-5 py-3.5 text-right">
                  {canEdit(u) && (
                    <div className="inline-flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenWfModal({ type: 'edit', user: u })}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenWfModal({ type: 'reset', user: u })}
                      >
                        Mot de passe
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const WorkflowAccountView: React.FC = () => {
  const {
    currentUser,
    changeOwnPassword,
    exportBackup,
    importBackup,
    logout,
    notify,
  } = useApp();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');

  if (!currentUser) return null;

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await changeOwnPassword(oldPw, newPw);
      setOldPw('');
      setNewPw('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card title="Changer mon mot de passe" subtitle="12 caractères minimum">
        <form onSubmit={handlePassword} className="space-y-4">
          <FormField label="Mot de passe actuel">
            <input
              className={inputCls}
              type="password"
              value={oldPw}
              onChange={(e) => setOldPw(e.target.value)}
              required
            />
          </FormField>
          <FormField label="Nouveau mot de passe">
            <input
              className={inputCls}
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
            />
          </FormField>
          <Button type="submit" size="sm">
            <Lock className="h-3.5 w-3.5" />
            Modifier le mot de passe
          </Button>
        </form>
      </Card>

      <Card
        title="Sauvegarde & session"
        subtitle="Les données sont enregistrées dans ce navigateur"
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" onClick={exportBackup}>
            Exporter une sauvegarde JSON
          </Button>
          {currentUser.role === 'ceo' && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-surface-hover)]">
              <Upload className="h-3.5 w-3.5" />
              Importer JSON
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importBackup(file);
                }}
              />
            </label>
          )}
          <Button variant="danger" size="sm" onClick={logout}>
            Déconnexion
          </Button>
        </div>
      </Card>
    </div>
  );
};
