import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createDemoWorkflowSeed, INITIAL_CRM_DATA } from '../data/seed';
import type {
  AgencySettings,
  AppPage,
  CrmCampaign,
  CrmClient,
  CrmData,
  CrmDeal,
  CrmInvoice,
  CrmKanbanTask,
  CrmMember,
  CrmProject,
  CrmQuote,
  Department,
  KanbanColumn,
  PipelineStage,
  ToastItem,
  UserRole,
  WorkflowData,
  WorkflowTaskStatus,
  WorkflowUser,
} from '../types';
import {
  addDaysISO,
  CRM_STORAGE_KEY,
  getActiveCollaborators,
  getActiveSpaceMembers,
  getMondayISO,
  getPendingValidations,
  getSpaceById,
  getUserDept,
  getUserName,
  hashPassword,
  isManager,
  nowFR,
  todayISO,
  validateEmail,
  validatePassword,
  WF_STORAGE_KEY,
} from '../utils/workflow';

const THEME_KEY = 'skaii_theme_v3';
const DEMO_FLAG_KEY = 'skaii_demo_seeded_v3';

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  tone: 'amber' | 'red' | 'blue' | 'green';
  targetPage: AppPage;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  wf: WorkflowData | null;
  currentUser: WorkflowUser | null;
  isDemoMode: boolean;
  crm: CrmData;
  currentPage: AppPage;
  setCurrentPage: (page: AppPage, filter?: { dept?: string; space?: string; kind?: string }) => void;
  weekISO: string;
  shiftWeek: (days: number) => void;
  taskFilter: { dept?: string; space?: string; kind?: string };
  setTaskFilter: React.Dispatch<
    React.SetStateAction<{ dept?: string; space?: string; kind?: string }>
  >;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  notifications: NotificationItem[];
  readNotifs: string[];
  markAllNotifsRead: () => void;

  // Auth & Workflow V2.2
  setupCeo: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  initDemoWorkspace: (role?: UserRole) => Promise<void>;
  logout: () => void;
  createUser: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    dept: Department | '';
  }) => Promise<void>;
  editUser: (input: {
    id: number;
    name: string;
    email: string;
    dept: Department | '';
    role?: UserRole;
    on?: number;
  }) => void;
  resetUserPassword: (id: number, password: string) => Promise<void>;
  changeOwnPassword: (oldPw: string, newPw: string) => Promise<void>;
  saveGoal: (deptOrGlobal: string, body: string) => void;
  publishMessage: (input: {
    title: string;
    body: string;
    links: string;
    audiences: string[];
  }) => void;
  replyToMessage: (mid: number, body: string) => void;
  sendPrivateMessage: (personId: number, body: string) => void;
  saveSpace: (input: {
    id?: number;
    kind: 'project' | 'group';
    name: string;
    desc: string;
    members: number[];
  }) => void;
  addResource: (input: {
    title: string;
    url: string;
    cat: string;
    vis: string;
    desc: string;
  }) => void;
  disableResource: (id: number) => void;
  createWorkflowTask: (input: {
    uid: number;
    title: string;
    detail: string;
    due: string;
    sp: number[];
  }) => void;
  updateTaskSpaces: (taskId: number, sp: number[]) => void;
  createTemplate: (input: {
    uid: number;
    title: string;
    detail: string;
    sp: number[];
  }) => void;
  disableTemplate: (id: number) => void;
  generateWeeklyTasks: () => void;
  submitWorkflowTask: (input: {
    id: number;
    links: string;
    note: string;
    review: boolean;
    status: WorkflowTaskStatus;
  }) => void;
  validateWorkflowTask: (input: {
    id: number;
    status: 'done' | 'correction';
    feedback: string;
  }) => void;
  saveWeeklyRemark: (body: string) => void;
  exportBackup: () => void;
  importBackup: (file: File) => void;

  // CRM Studio CRUD
  addClient: (client: Omit<CrmClient, 'id' | 'createdAt'>) => void;
  updateClient: (client: CrmClient) => void;
  deleteClient: (id: string) => void;
  addDeal: (deal: Omit<CrmDeal, 'id'>) => void;
  moveDealStage: (id: string, stage: PipelineStage) => void;
  updateDeal: (deal: CrmDeal) => void;
  deleteDeal: (id: string) => void;
  addProject: (project: Omit<CrmProject, 'id' | 'code'>) => void;
  updateProject: (project: CrmProject) => void;
  addKanbanTask: (task: Omit<CrmKanbanTask, 'id'>) => void;
  moveKanbanTask: (id: string, col: KanbanColumn) => void;
  deleteKanbanTask: (id: string) => void;
  toggleDailyTask: (id: string) => void;
  addDailyTask: (title: string, assignee: string, priority: 'high' | 'med' | 'low') => void;
  addInvoice: (invoice: Omit<CrmInvoice, 'id' | 'number'>) => void;
  updateInvoiceStatus: (id: string, status: CrmInvoice['status']) => void;
  addQuote: (quote: Omit<CrmQuote, 'id' | 'number'>) => void;
  updateQuoteStatus: (id: string, status: CrmQuote['status']) => void;
  convertQuoteToInvoice: (quoteId: string) => void;
  addCampaign: (campaign: Omit<CrmCampaign, 'id'>) => void;
  toggleCampaignStatus: (id: string) => void;
  addTeamMember: (member: Omit<CrmMember, 'id'>) => void;
  updateSettings: (settings: AgencySettings) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadWorkflow(): WorkflowData | null {
  try {
    const raw = localStorage.getItem(WF_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WorkflowData) : null;
  } catch {
    return null;
  }
}

function loadCrm(): CrmData {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) return INITIAL_CRM_DATA;
    return { ...INITIAL_CRM_DATA, ...(JSON.parse(raw) as Partial<CrmData>) };
  } catch {
    return INITIAL_CRM_DATA;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [wf, setWf] = useState<WorkflowData | null>(() => loadWorkflow());
  const [crm, setCrm] = useState<CrmData>(() => loadCrm());
  const [isDemoMode, setIsDemoMode] = useState<boolean>(
    () => localStorage.getItem(DEMO_FLAG_KEY) === '1'
  );

  const [currentUserId, setCurrentUserId] = useState<number | null>(() => {
    try {
      const idRaw = sessionStorage.getItem(`${WF_STORAGE_KEY}u`);
      return idRaw ? Number(idRaw) : null;
    } catch {
      return null;
    }
  });

  const currentUser = useMemo(() => {
    if (!wf || !currentUserId) return null;
    return wf.users.find((u) => u.id === currentUserId && u.on === 1) ?? null;
  }, [wf, currentUserId]);

  const [currentPage, setCurrentPageState] = useState<AppPage>(() => {
    const u = loadWorkflow()?.users.find(
      (x) => x.id === Number(sessionStorage.getItem(`${WF_STORAGE_KEY}u`)) && x.on === 1
    );
    if (u?.role === 'team') return 'wf-dashboard';
    return 'crm-dashboard';
  });

  const [weekISO, setWeekISO] = useState<string>(() => getMondayISO(new Date()));
  const [taskFilter, setTaskFilter] = useState<{
    dept?: string;
    space?: string;
    kind?: string;
  }>({});
  const [globalSearch, setGlobalSearch] = useState('');
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [readNotifs, setReadNotifs] = useState<string[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (wf) {
      try {
        localStorage.setItem(WF_STORAGE_KEY, JSON.stringify(wf));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [wf]);

  useEffect(() => {
    try {
      localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(crm));
    } catch {
      // ignore storage quota errors
    }
  }, [crm]);

  // Global Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = (message: string, tone: ToastItem['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const setCurrentPage = (
    page: AppPage,
    filter?: { dept?: string; space?: string; kind?: string }
  ) => {
    if (currentUser?.role === 'team' && page.startsWith('crm-')) return;
    if (filter) setTaskFilter(filter);
    else if (page !== 'wf-tasks') setTaskFilter({});
    setCurrentPageState(page);
  };

  const shiftWeek = (days: number) => {
    if (days === 0) setWeekISO(getMondayISO(new Date()));
    else setWeekISO((prev) => addDaysISO(prev, days));
  };

  const notifications = useMemo<NotificationItem[]>(() => {
    if (!currentUser || !wf) return [];
    const list: NotificationItem[] = [];
    const pendingVal = getPendingValidations(wf, currentUser, weekISO);
    if (pendingVal.length > 0) {
      list.push({
        id: 'notif-validations',
        title: `${pendingVal.length} validation(s) en attente`,
        detail: 'Actions soumises par les pôles cette semaine',
        tone: 'amber',
        targetPage: 'wf-review',
      });
    }
    if (isManager(currentUser)) {
      const lateInvoices = crm.invoices.filter((i) => i.status === 'late');
      if (lateInvoices.length > 0) {
        list.push({
          id: 'notif-invoices',
          title: `${lateInvoices.length} facture(s) en retard`,
          detail: lateInvoices.map((i) => `${i.number} · ${i.clientName}`).join(', '),
          tone: 'red',
          targetPage: 'crm-facturation',
        });
      }
      const lateProjects = crm.projects.filter((p) => p.status === 'late');
      if (lateProjects.length > 0) {
        list.push({
          id: 'notif-projects',
          title: `${lateProjects.length} projet(s) hors délai`,
          detail: lateProjects.map((p) => p.title).join(', '),
          tone: 'red',
          targetPage: 'crm-projets',
        });
      }
      const pendingQuotes = crm.quotes.filter((q) => q.status === 'pending');
      if (pendingQuotes.length > 0) {
        list.push({
          id: 'notif-quotes',
          title: `${pendingQuotes.length} devis en attente de signature`,
          detail: 'Relance commerciale recommandée',
          tone: 'blue',
          targetPage: 'crm-devis',
        });
      }
    } else {
      const corrTasks = wf.tasks.filter(
        (t) => t.w === weekISO && t.uid === currentUser.id && t.st === 'correction'
      );
      if (corrTasks.length > 0) {
        list.push({
          id: 'notif-corrections',
          title: `${corrTasks.length} action(s) à corriger`,
          detail: 'Consultez les retours de validation',
          tone: 'amber',
          targetPage: 'wf-tasks',
        });
      }
    }
    return list;
  }, [currentUser, wf, weekISO, crm.invoices, crm.projects, crm.quotes]);

  const markAllNotifsRead = () => {
    setReadNotifs(notifications.map((n) => n.id));
  };

  // Helper assertion
  const requireRole = (...roles: UserRole[]): WorkflowUser => {
    if (!currentUser || !roles.includes(currentUser.role)) {
      throw new Error('Accès interdit pour ce rôle.');
    }
    return currentUser;
  };

  const ensureValidTaskSpaces = (
    data: WorkflowData,
    uid: number,
    spaceIds: number[]
  ) => {
    const collab = getActiveCollaborators(data).find((u) => u.id === uid);
    if (!collab) throw new Error('Collaborateur invalide.');
    for (const sid of spaceIds) {
      const sp = getSpaceById(data, sid);
      if (!sp || sp.on !== 1 || !sp.m.includes(uid)) {
        throw new Error(
          'Le collaborateur doit être membre des projets ou groupes sélectionnés.'
        );
      }
    }
  };

  // Auth & Workflow implementations
  const setupCeo = async (name: string, email: string, password: string) => {
    if (wf) throw new Error('Plateforme déjà initialisée.');
    if (!name.trim()) throw new Error('Nom complet requis.');
    validateEmail(email);
    validatePassword(password);
    const hash = await hashPassword(email, password);
    const next: WorkflowData = {
      n: 2,
      users: [
        {
          id: 1,
          name: name.trim(),
          email: email.toLowerCase().trim(),
          h: hash,
          role: 'ceo',
          dept: '',
          on: 1,
        },
      ],
      goals: {},
      msgs: [],
      replies: [],
      tpl: [],
      tasks: [],
      rem: {},
      spaces: [],
      res: [],
      priv: [],
    };
    localStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    setWf(next);
    sessionStorage.setItem(`${WF_STORAGE_KEY}u`, '1');
    setCurrentUserId(1);
    setCurrentPageState('crm-dashboard');
    notify('Compte CEO créé avec succès.', 'success');
  };

  const login = async (email: string, password: string) => {
    if (!wf) throw new Error('Aucun compte configuré.');
    const targetEmail = email.toLowerCase().trim();
    const user = wf.users.find((u) => u.email === targetEmail && u.on === 1);
    if (!user) throw new Error('Identifiants incorrects.');
    const hash = await hashPassword(targetEmail, password);
    if (user.h !== hash) throw new Error('Identifiants incorrects.');
    sessionStorage.setItem(`${WF_STORAGE_KEY}u`, String(user.id));
    setCurrentUserId(user.id);
    setCurrentPageState(user.role === 'team' ? 'wf-dashboard' : 'crm-dashboard');
    notify(`Bienvenue, ${user.name.split(' ')[0]}`, 'success');
  };

  const initDemoWorkspace = async (role: UserRole = 'ceo') => {
    const seed = await createDemoWorkflowSeed();
    localStorage.setItem(DEMO_FLAG_KEY, '1');
    setIsDemoMode(true);
    setWf(seed);
    const user =
      seed.users.find((u) => u.role === role && u.on === 1) ?? seed.users[0];
    sessionStorage.setItem(`${WF_STORAGE_KEY}u`, String(user.id));
    setCurrentUserId(user.id);
    setCurrentPageState(user.role === 'team' ? 'wf-dashboard' : 'crm-dashboard');
    notify(`Espace démo ouvert en tant que ${user.name}`, 'success');
  };

  const logout = () => {
    sessionStorage.removeItem(`${WF_STORAGE_KEY}u`);
    setCurrentUserId(null);
    notify('Session fermée.');
  };

  const createUser = async (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    dept: Department | '';
  }) => {
    if (!wf) return;
    const actor = requireRole('ceo', 'ro');
    validateEmail(input.email);
    validatePassword(input.password);
    const allowed: UserRole[] = actor.role === 'ceo' ? ['ceo', 'ro', 'team'] : ['team'];
    if (!allowed.includes(input.role)) throw new Error('Rôle non autorisé.');
    const lowerEmail = input.email.toLowerCase().trim();
    if (wf.users.some((u) => u.email === lowerEmail)) {
      throw new Error('Cette adresse email existe déjà.');
    }
    const h = await hashPassword(lowerEmail, input.password);
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        users: [
          ...prev.users,
          {
            id: nextId,
            name: input.name.trim(),
            email: lowerEmail,
            h,
            role: input.role,
            dept: input.role === 'team' ? input.dept : '',
            on: 1,
          },
        ],
      };
    });
    notify(`Compte ${input.name} créé.`, 'success');
  };

  const editUser = (input: {
    id: number;
    name: string;
    email: string;
    dept: Department | '';
    role?: UserRole;
    on?: number;
  }) => {
    if (!wf) return;
    const actor = requireRole('ceo', 'ro');
    const target = wf.users.find((u) => u.id === input.id);
    if (
      !target ||
      target.id === actor.id ||
      !(
        (actor.role === 'ceo' && target.role !== 'ceo') ||
        (actor.role === 'ro' && target.role === 'team')
      )
    ) {
      throw new Error('Compte non autorisé.');
    }
    validateEmail(input.email);
    const lowerEmail = input.email.toLowerCase().trim();
    if (wf.users.some((u) => u.id !== target.id && u.email === lowerEmail)) {
      throw new Error('Cette adresse email existe déjà.');
    }
    setWf((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== input.id) return u;
          const nextRole = actor.role === 'ceo' && input.role ? input.role : u.role;
          return {
            ...u,
            name: input.name.trim(),
            email: lowerEmail,
            role: nextRole,
            on: actor.role === 'ceo' && input.on !== undefined ? input.on : u.on,
            dept: nextRole === 'team' ? input.dept : '',
          };
        }),
      };
    });
    notify('Compte mis à jour.', 'success');
  };

  const resetUserPassword = async (id: number, password: string) => {
    if (!wf) return;
    const actor = requireRole('ceo', 'ro');
    const target = wf.users.find((u) => u.id === id);
    if (
      !target ||
      target.id === actor.id ||
      !(
        (actor.role === 'ceo' && target.role !== 'ceo') ||
        (actor.role === 'ro' && target.role === 'team')
      )
    ) {
      throw new Error('Compte non autorisé.');
    }
    validatePassword(password);
    const h = await hashPassword(target.email, password);
    setWf((prev) =>
      prev
        ? { ...prev, users: prev.users.map((u) => (u.id === id ? { ...u, h } : u)) }
        : prev
    );
    notify('Mot de passe réinitialisé.', 'success');
  };

  const changeOwnPassword = async (oldPw: string, newPw: string) => {
    if (!currentUser) throw new Error('Non connecté.');
    const oldHash = await hashPassword(currentUser.email, oldPw);
    if (currentUser.h !== oldHash) throw new Error('Mot de passe actuel invalide.');
    validatePassword(newPw);
    const newHash = await hashPassword(currentUser.email, newPw);
    setWf((prev) =>
      prev
        ? {
            ...prev,
            users: prev.users.map((u) =>
              u.id === currentUser.id ? { ...u, h: newHash } : u
            ),
          }
        : prev
    );
    notify('Mot de passe modifié avec succès.', 'success');
  };

  const saveGoal = (deptOrGlobal: string, body: string) => {
    requireRole('ceo', 'ro');
    setWf((prev) =>
      prev
        ? {
            ...prev,
            goals: { ...prev.goals, [`${weekISO}|${deptOrGlobal}`]: body },
          }
        : prev
    );
    notify(`Objectif "${deptOrGlobal}" enregistré.`, 'success');
  };

  const publishMessage = (input: {
    title: string;
    body: string;
    links: string;
    audiences: string[];
  }) => {
    if (!wf) return;
    const actor = requireRole('ceo', 'ro');
    if (!input.title.trim() || !input.body.trim() || input.audiences.length === 0) {
      throw new Error('Sujet, message et destinataires obligatoires.');
    }
    const activeCollabs = getActiveCollaborators(wf);
    const activeSet = new Set(activeCollabs.map((u) => u.id));
    const recipients: number[] = [];
    const labels: string[] = [];

    for (const token of input.audiences) {
      if (token === 'all') {
        recipients.push(...activeCollabs.map((u) => u.id));
        labels.push('Toutes les équipes');
      } else if (token.startsWith('dept:')) {
        const deptName = token.slice(5);
        labels.push(deptName);
        recipients.push(
          ...activeCollabs.filter((u) => u.dept === deptName).map((u) => u.id)
        );
      } else if (token.startsWith('space:')) {
        const sp = getSpaceById(wf, Number(token.slice(6)));
        if (sp) {
          labels.push(`${sp.kind === 'project' ? 'Projet' : 'Groupe'} : ${sp.name}`);
          recipients.push(...getActiveSpaceMembers(wf, sp));
        }
      } else if (token.startsWith('person:')) {
        const pid = Number(token.slice(7));
        labels.push(getUserName(wf, pid));
        recipients.push(pid);
      }
    }

    const deduped = [...new Set(recipients)].filter((id) => activeSet.has(id));
    if (deduped.length === 0) {
      throw new Error('Aucun collaborateur actif dans les destinataires.');
    }

    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        msgs: [
          ...prev.msgs,
          {
            id: nextId,
            w: weekISO,
            from: actor.id,
            title: input.title.trim(),
            body: input.body.trim(),
            links: input.links.trim(),
            aud: labels.join(' · '),
            rec: deduped,
            at: nowFR(),
          },
        ],
      };
    });
    notify(`Communication publiée à ${deduped.length} destinataire(s).`, 'success');
  };

  const replyToMessage = (mid: number, body: string) => {
    if (!wf) return;
    const actor = requireRole('team');
    const msg = wf.msgs.find((m) => m.id === mid && m.rec.includes(actor.id));
    if (!msg || !body.trim()) throw new Error('Réponse invalide.');
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        replies: [
          ...prev.replies,
          { id: nextId, mid, uid: actor.id, body: body.trim(), at: nowFR() },
        ],
      };
    });
    notify('Réponse privée envoyée au RO.', 'success');
  };

  const sendPrivateMessage = (personId: number, body: string) => {
    if (!wf) return;
    const actor = requireRole('team', 'ro');
    const targetUid = actor.role === 'team' ? actor.id : personId;
    if (!getActiveCollaborators(wf).some((u) => u.id === targetUid) || !body.trim()) {
      throw new Error('Destinataire ou message invalide.');
    }
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        priv: [
          ...prev.priv,
          {
            id: nextId,
            uid: targetUid,
            from: actor.id,
            body: body.trim(),
            at: nowFR(),
          },
        ],
      };
    });
    notify('Message privé envoyé.', 'success');
  };

  const saveSpace = (input: {
    id?: number;
    kind: 'project' | 'group';
    name: string;
    desc: string;
    members: number[];
  }) => {
    if (!wf) return;
    requireRole('ceo', 'ro');
    if (!input.name.trim()) throw new Error('Nom requis.');
    const activeIds = new Set(getActiveCollaborators(wf).map((u) => u.id));
    for (const mid of input.members) {
      if (!activeIds.has(mid)) throw new Error('Membre invalide.');
    }
    if (
      wf.spaces.some(
        (s) =>
          s.kind === input.kind &&
          s.name.toLowerCase() === input.name.trim().toLowerCase() &&
          s.id !== input.id
      )
    ) {
      throw new Error('Ce nom existe déjà.');
    }
    setWf((prev) => {
      if (!prev) return prev;
      if (input.id) {
        return {
          ...prev,
          spaces: prev.spaces.map((s) =>
            s.id === input.id
              ? {
                  ...s,
                  name: input.name.trim(),
                  desc: input.desc.trim(),
                  m: input.members,
                }
              : s
          ),
        };
      }
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        spaces: [
          ...prev.spaces,
          {
            id: nextId,
            kind: input.kind,
            name: input.name.trim(),
            desc: input.desc.trim(),
            m: input.members,
            on: 1,
          },
        ],
      };
    });
    notify(input.id ? 'Espace mis à jour.' : 'Espace créé.', 'success');
  };

  const addResource = (input: {
    title: string;
    url: string;
    cat: string;
    vis: string;
    desc: string;
  }) => {
    requireRole('ceo', 'ro');
    if (!/^https:\/\//i.test(input.url.trim())) {
      throw new Error('Fournir un lien HTTPS valide.');
    }
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        res: [
          ...prev.res,
          {
            id: nextId,
            title: input.title.trim(),
            cat: input.cat,
            url: input.url.trim(),
            desc: input.desc.trim(),
            vis: input.vis,
            on: 1,
          },
        ],
      };
    });
    notify('Ressource ajoutée au Drive interne.', 'success');
  };

  const disableResource = (id: number) => {
    requireRole('ceo', 'ro');
    setWf((prev) =>
      prev
        ? { ...prev, res: prev.res.map((r) => (r.id === id ? { ...r, on: 0 } : r)) }
        : prev
    );
    notify('Ressource retirée.');
  };

  const createWorkflowTask = (input: {
    uid: number;
    title: string;
    detail: string;
    due: string;
    sp: number[];
  }) => {
    if (!wf) return;
    requireRole('ceo', 'ro');
    ensureValidTaskSpaces(wf, input.uid, input.sp);
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        tasks: [
          ...prev.tasks,
          {
            id: nextId,
            w: weekISO,
            uid: input.uid,
            title: input.title.trim(),
            detail: input.detail.trim(),
            due: input.due,
            st: 'todo',
            links: '',
            note: '',
            fb: '',
            tpl: 0,
            sp: input.sp,
          },
        ],
      };
    });
    notify('Action clé attribuée.', 'success');
  };

  const updateTaskSpaces = (taskId: number, sp: number[]) => {
    if (!wf) return;
    requireRole('ceo', 'ro');
    const task = wf.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Action introuvable.');
    ensureValidTaskSpaces(wf, task.uid, sp);
    setWf((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, sp } : t)),
          }
        : prev
    );
    notify('Associations mises à jour.', 'success');
  };

  const createTemplate = (input: {
    uid: number;
    title: string;
    detail: string;
    sp: number[];
  }) => {
    if (!wf) return;
    requireRole('ceo', 'ro');
    ensureValidTaskSpaces(wf, input.uid, input.sp);
    setWf((prev) => {
      if (!prev) return prev;
      const nextId = prev.n;
      return {
        ...prev,
        n: nextId + 1,
        tpl: [
          ...prev.tpl,
          {
            id: nextId,
            uid: input.uid,
            title: input.title.trim(),
            detail: input.detail.trim(),
            on: 1,
            sp: input.sp,
          },
        ],
      };
    });
    notify('Modèle récurrent créé.', 'success');
  };

  const disableTemplate = (id: number) => {
    requireRole('ceo', 'ro');
    setWf((prev) =>
      prev
        ? { ...prev, tpl: prev.tpl.map((t) => (t.id === id ? { ...t, on: 0 } : t)) }
        : prev
    );
    notify('Modèle désactivé.');
  };

  const generateWeeklyTasks = () => {
    if (!wf) return;
    requireRole('ceo', 'ro');
    const activeIds = new Set(getActiveCollaborators(wf).map((u) => u.id));
    let count = 0;

    setWf((prev) => {
      if (!prev) return prev;
      let nextN = prev.n;
      const added = [...prev.tasks];

      for (const tpl of prev.tpl) {
        if (tpl.on !== 1 || !activeIds.has(tpl.uid)) continue;
        if (added.some((t) => t.w === weekISO && t.tpl === tpl.id)) continue;
        const validSp = tpl.sp.filter((sid) => {
          const sp = prev.spaces.find((s) => s.id === sid);
          return sp && sp.on === 1 && sp.m.includes(tpl.uid);
        });
        added.push({
          id: nextN++,
          w: weekISO,
          uid: tpl.uid,
          title: tpl.title,
          detail: tpl.detail,
          due: addDaysISO(weekISO, 4),
          st: 'todo',
          links: '',
          note: '',
          fb: '',
          tpl: tpl.id,
          sp: validSp,
        });
        count++;
      }

      return { ...prev, n: nextN, tasks: added };
    });
    notify(`${count} action(s) générée(s) pour cette semaine.`, 'success');
  };

  const submitWorkflowTask = (input: {
    id: number;
    links: string;
    note: string;
    review: boolean;
    status: WorkflowTaskStatus;
  }) => {
    if (!wf) return;
    const actor = requireRole('team');
    const task = wf.tasks.find(
      (t) => t.id === input.id && t.uid === actor.id && t.st !== 'done'
    );
    if (!task) throw new Error('Action introuvable.');
    setWf((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === input.id
                ? {
                    ...t,
                    st: input.review ? 'review' : input.status,
                    links: input.links.trim(),
                    note: input.note.trim(),
                  }
                : t
            ),
          }
        : prev
    );
    notify(
      input.review ? 'Action soumise pour validation.' : 'Progression enregistrée.',
      'success'
    );
  };

  const validateWorkflowTask = (input: {
    id: number;
    status: 'done' | 'correction';
    feedback: string;
  }) => {
    if (!wf || !currentUser) return;
    const task = wf.tasks.find((t) => t.id === input.id);
    const dept = task ? getUserDept(wf, task.uid) : '';
    const allowed =
      (currentUser.role === 'ro' && dept !== 'Développement') ||
      (currentUser.role === 'ceo' && dept === 'Développement');
    if (!task || task.st !== 'review' || !allowed) {
      throw new Error('Validation non autorisée pour votre rôle.');
    }
    setWf((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === input.id
                ? { ...t, st: input.status, fb: input.feedback.trim() }
                : t
            ),
          }
        : prev
    );
    notify(
      input.status === 'done' ? 'Action validée.' : 'Demande de correction envoyée.',
      input.status === 'done' ? 'success' : 'warning'
    );
  };

  const saveWeeklyRemark = (body: string) => {
    const actor = requireRole('team');
    setWf((prev) =>
      prev
        ? {
            ...prev,
            rem: { ...prev.rem, [`${weekISO}|${actor.id}`]: body.trim() },
          }
        : prev
    );
    notify('Analyse hebdomadaire enregistrée.', 'success');
  };

  const exportBackup = () => {
    const payload = { workflow: wf, crm };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skaii-crm-sauvegarde-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Sauvegarde JSON téléchargée.', 'success');
  };

  const importBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.workflow?.users) {
          setWf(parsed.workflow);
          if (parsed.crm) setCrm(parsed.crm);
          notify('Sauvegarde complète restaurée.', 'success');
          return;
        }
        if (parsed.users) {
          setWf(parsed as WorkflowData);
          notify('Sauvegarde Workflow V2.2 importée.', 'success');
          return;
        }
        throw new Error('Format invalide');
      } catch {
        notify('Fichier JSON invalide.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // CRM Studio CRUD
  const pushActivity = (
    title: string,
    detail: string,
    tone: 'green' | 'blue' | 'amber' | 'purple',
    icon: 'payment' | 'quote' | 'campaign' | 'prospect' | 'project'
  ) => ({
    id: `act-${Date.now()}`,
    title,
    detail,
    time: 'À l’instant',
    tone,
    icon,
  });

  const addClient = (client: Omit<CrmClient, 'id' | 'createdAt'>) => {
    const created: CrmClient = {
      ...client,
      id: `cli-${Date.now()}`,
      createdAt: todayISO(),
    };
    setCrm((prev) => ({
      ...prev,
      clients: [created, ...prev.clients],
      activities: [
        pushActivity('Nouveau client', `${created.name} · ${created.sector}`, 'purple', 'prospect'),
        ...prev.activities.slice(0, 9),
      ],
    }));
    notify(`Client "${created.name}" ajouté.`, 'success');
  };

  const updateClient = (client: CrmClient) => {
    setCrm((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === client.id ? client : c)),
    }));
    notify(`Fiche "${client.name}" mise à jour.`, 'success');
  };

  const deleteClient = (id: string) => {
    setCrm((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
    notify('Client supprimé.');
  };

  const addDeal = (deal: Omit<CrmDeal, 'id'>) => {
    const created: CrmDeal = { ...deal, id: `deal-${Date.now()}` };
    setCrm((prev) => ({
      ...prev,
      deals: [created, ...prev.deals],
      activities: [
        pushActivity('Nouvelle opportunité', `${created.company} · ${created.value.toLocaleString('fr-FR')} MAD`, 'blue', 'quote'),
        ...prev.activities.slice(0, 9),
      ],
    }));
    notify(`Opportunité "${created.company}" ajoutée.`, 'success');
  };

  const moveDealStage = (id: string, stage: PipelineStage) => {
    const probs: Record<PipelineStage, number> = {
      prospect: 25,
      qualifie: 50,
      proposition: 70,
      negociation: 85,
      gagne: 100,
      perdu: 0,
    };
    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === id
          ? { ...d, stage, daysInStage: 0, probability: probs[stage] }
          : d
      ),
    }));
    notify('Opportunité déplacée.', 'success');
  };

  const updateDeal = (deal: CrmDeal) => {
    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === deal.id ? deal : d)),
    }));
    notify('Opportunité mise à jour.', 'success');
  };

  const deleteDeal = (id: string) => {
    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d.id !== id),
    }));
    notify('Opportunité supprimée.');
  };

  const addProject = (project: Omit<CrmProject, 'id' | 'code'>) => {
    setCrm((prev) => {
      const nextNum = 130 + prev.projects.length;
      const created: CrmProject = {
        ...project,
        id: `prj-${Date.now()}`,
        code: `PRJ-0${nextNum}`,
      };
      return {
        ...prev,
        projects: [created, ...prev.projects],
        activities: [
          pushActivity('Nouveau projet', `${created.title} · ${created.clientName}`, 'green', 'project'),
          ...prev.activities.slice(0, 9),
        ],
      };
    });
    notify(`Projet "${project.title}" créé.`, 'success');
  };

  const updateProject = (project: CrmProject) => {
    setCrm((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? project : p)),
    }));
    notify('Projet mis à jour.', 'success');
  };

  const addKanbanTask = (task: Omit<CrmKanbanTask, 'id'>) => {
    setCrm((prev) => ({
      ...prev,
      kanbanTasks: [{ ...task, id: `kt-${Date.now()}` }, ...prev.kanbanTasks],
    }));
    notify('Tâche ajoutée au Kanban.', 'success');
  };

  const moveKanbanTask = (id: string, col: KanbanColumn) => {
    setCrm((prev) => ({
      ...prev,
      kanbanTasks: prev.kanbanTasks.map((t) =>
        t.id === id ? { ...t, column: col } : t
      ),
    }));
  };

  const deleteKanbanTask = (id: string) => {
    setCrm((prev) => ({
      ...prev,
      kanbanTasks: prev.kanbanTasks.filter((t) => t.id !== id),
    }));
    notify('Tâche supprimée.');
  };

  const toggleDailyTask = (id: string) => {
    setCrm((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const addDailyTask = (
    title: string,
    assignee: string,
    priority: 'high' | 'med' | 'low'
  ) => {
    setCrm((prev) => ({
      ...prev,
      dailyTasks: [
        {
          id: `dt-${Date.now()}`,
          title,
          assignee,
          time: new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          priority,
          done: false,
        },
        ...prev.dailyTasks,
      ],
    }));
    notify('Tâche ajoutée pour aujourd’hui.', 'success');
  };

  const addInvoice = (invoice: Omit<CrmInvoice, 'id' | 'number'>) => {
    setCrm((prev) => {
      const nextNum = 892 + prev.invoices.length;
      const number = `${prev.settings.invoicePrefix}0${nextNum}`;
      return {
        ...prev,
        invoices: [{ ...invoice, id: `inv-${Date.now()}`, number }, ...prev.invoices],
      };
    });
    notify('Facture émise avec succès.', 'success');
  };

  const updateInvoiceStatus = (id: string, status: CrmInvoice['status']) => {
    setCrm((prev) => {
      const target = prev.invoices.find((i) => i.id === id);
      const nextActivities =
        status === 'paid' && target
          ? [
              pushActivity(
                'Paiement reçu',
                `${target.clientName} · ${Math.round(
                  target.amountHT * (1 + target.tvaRate / 100)
                ).toLocaleString('fr-FR')} MAD`,
                'green',
                'payment'
              ),
              ...prev.activities.slice(0, 9),
            ]
          : prev.activities;
      return {
        ...prev,
        invoices: prev.invoices.map((i) => (i.id === id ? { ...i, status } : i)),
        activities: nextActivities,
      };
    });
    notify(
      status === 'paid' ? 'Facture marquée comme payée.' : 'Statut facture modifié.',
      'success'
    );
  };

  const addQuote = (quote: Omit<CrmQuote, 'id' | 'number'>) => {
    setCrm((prev) => {
      const nextNum = 246 + prev.quotes.length;
      const number = `${prev.settings.quotePrefix}0${nextNum}`;
      return {
        ...prev,
        quotes: [{ ...quote, id: `dev-${Date.now()}`, number }, ...prev.quotes],
      };
    });
    notify('Devis créé avec succès.', 'success');
  };

  const updateQuoteStatus = (id: string, status: CrmQuote['status']) => {
    setCrm((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === id ? { ...q, status } : q)),
    }));
    notify(
      status === 'accepted' ? 'Devis accepté.' : 'Statut devis mis à jour.',
      'success'
    );
  };

  const convertQuoteToInvoice = (quoteId: string) => {
    const quote = crm.quotes.find((q) => q.id === quoteId);
    if (!quote) return;
    const tvaRate = crm.settings.tvaRate;
    const amountHT = Math.round(quote.amount / (1 + tvaRate / 100));
    addInvoice({
      clientName: quote.clientName,
      services: quote.services,
      amountHT,
      tvaRate,
      issueDate: new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      dueDate: addDaysISO(todayISO(), crm.settings.paymentDelayDays),
      status: 'pending',
    });
    updateQuoteStatus(quoteId, 'accepted');
  };

  const addCampaign = (campaign: Omit<CrmCampaign, 'id'>) => {
    setCrm((prev) => ({
      ...prev,
      campaigns: [{ ...campaign, id: `cmp-${Date.now()}` }, ...prev.campaigns],
      activities: [
        pushActivity('Campagne lancée', `${campaign.name} (${campaign.platform})`, 'amber', 'campaign'),
        ...prev.activities.slice(0, 9),
      ],
    }));
    notify(`Campagne "${campaign.name}" lancée.`, 'success');
  };

  const toggleCampaignStatus = (id: string) => {
    setCrm((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) =>
        c.id === id
          ? { ...c, status: c.status === 'active' ? 'paused' : 'active' }
          : c
      ),
    }));
    notify('Statut campagne mis à jour.');
  };

  const addTeamMember = (member: Omit<CrmMember, 'id'>) => {
    setCrm((prev) => ({
      ...prev,
      teamMembers: [...prev.teamMembers, { ...member, id: `tm-${Date.now()}` }],
    }));
    notify(`Membre "${member.name}" ajouté à l’équipe.`, 'success');
  };

  const updateSettings = (settings: AgencySettings) => {
    setCrm((prev) => ({ ...prev, settings }));
    notify('Paramètres de la plateforme sauvegardés.', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        wf,
        currentUser,
        isDemoMode,
        crm,
        currentPage,
        setCurrentPage,
        weekISO,
        shiftWeek,
        taskFilter,
        setTaskFilter,
        globalSearch,
        setGlobalSearch,
        commandOpen,
        setCommandOpen,
        toasts,
        notify,
        notifications,
        readNotifs,
        markAllNotifsRead,
        setupCeo,
        login,
        initDemoWorkspace,
        logout,
        createUser,
        editUser,
        resetUserPassword,
        changeOwnPassword,
        saveGoal,
        publishMessage,
        replyToMessage,
        sendPrivateMessage,
        saveSpace,
        addResource,
        disableResource,
        createWorkflowTask,
        updateTaskSpaces,
        createTemplate,
        disableTemplate,
        generateWeeklyTasks,
        submitWorkflowTask,
        validateWorkflowTask,
        saveWeeklyRemark,
        exportBackup,
        importBackup,
        addClient,
        updateClient,
        deleteClient,
        addDeal,
        moveDealStage,
        updateDeal,
        deleteDeal,
        addProject,
        updateProject,
        addKanbanTask,
        moveKanbanTask,
        deleteKanbanTask,
        toggleDailyTask,
        addDailyTask,
        addInvoice,
        updateInvoiceStatus,
        addQuote,
        updateQuoteStatus,
        convertQuoteToInvoice,
        addCampaign,
        toggleCampaignStatus,
        addTeamMember,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
