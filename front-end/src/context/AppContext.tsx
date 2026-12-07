import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createDemoWorkflowSeed, INITIAL_CRM_DATA } from '../data/seed';
import {
  apiRequest,
  ApiNetworkError,
  fetchAuthorizedBlobUrl,
  getStoredToken,
  setStoredToken,
} from '../services/api';
import {
  hydrateWorkspaceFromApi,
  mapApiActivity,
  mapApiCampaign,
  mapApiClient,
  mapApiDailyTask,
  mapApiDeal,
  mapApiInvoice,
  mapApiKanbanTask,
  mapApiMember,
  mapApiMessage,
  mapApiPrivateMessage,
  mapApiProject,
  mapApiQuote,
  mapApiReply,
  mapApiResource,
  mapApiSettings,
  mapApiSpace,
  mapApiTask,
  mapApiTemplate,
  mapApiUser,
  type ApiCampaignRecord,
  type ApiClientRecord,
  type ApiDailyTaskRecord,
  type ApiDealRecord,
  type ApiInvoiceRecord,
  type ApiKanbanTaskRecord,
  type ApiMemberRecord,
  type ApiProjectRecord,
  type ApiQuoteRecord,
  type ApiSettingsRecord,
  type ApiUserRecord,
} from '../services/mappers';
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
  QuotePdfAttachment,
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
  readQuotePdfFile,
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
  backendOnline: boolean;
  backendInitialized: boolean | null;
  authChecking: boolean;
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
  }) => Promise<void> | void;
  resetUserPassword: (id: number, password: string) => Promise<void>;
  changeOwnPassword: (oldPw: string, newPw: string) => Promise<void>;
  saveGoal: (deptOrGlobal: string, body: string) => Promise<void> | void;
  publishMessage: (input: {
    title: string;
    body: string;
    links: string;
    audiences: string[];
  }) => Promise<void> | void;
  replyToMessage: (mid: number, body: string) => Promise<void> | void;
  sendPrivateMessage: (personId: number, body: string) => Promise<void> | void;
  saveSpace: (input: {
    id?: number;
    kind: 'project' | 'group';
    name: string;
    desc: string;
    members: number[];
  }) => Promise<void> | void;
  addResource: (input: {
    title: string;
    url: string;
    cat: string;
    vis: string;
    desc: string;
  }) => Promise<void> | void;
  disableResource: (id: number) => Promise<void> | void;
  createWorkflowTask: (input: {
    uid: number;
    title: string;
    detail: string;
    due: string;
    sp: number[];
  }) => Promise<void> | void;
  updateTaskSpaces: (taskId: number, sp: number[]) => Promise<void> | void;
  createTemplate: (input: {
    uid: number;
    title: string;
    detail: string;
    sp: number[];
  }) => Promise<void> | void;
  disableTemplate: (id: number) => Promise<void> | void;
  generateWeeklyTasks: () => Promise<void> | void;
  submitWorkflowTask: (input: {
    id: number;
    links: string;
    note: string;
    review: boolean;
    status: WorkflowTaskStatus;
  }) => Promise<void> | void;
  validateWorkflowTask: (input: {
    id: number;
    status: 'done' | 'correction';
    feedback: string;
  }) => Promise<void> | void;
  saveWeeklyRemark: (body: string) => Promise<void> | void;
  exportBackup: () => void;
  importBackup: (file: File) => void;

  // CRM Studio CRUD
  addClient: (client: Omit<CrmClient, 'id' | 'createdAt'>) => Promise<boolean> | boolean;
  updateClient: (client: CrmClient) => Promise<boolean> | boolean;
  deleteClient: (id: string) => Promise<void> | void;
  addDeal: (deal: Omit<CrmDeal, 'id'>) => Promise<void> | void;
  moveDealStage: (id: string, stage: PipelineStage) => Promise<void> | void;
  updateDeal: (deal: CrmDeal) => Promise<void> | void;
  deleteDeal: (id: string) => Promise<void> | void;
  addProject: (project: Omit<CrmProject, 'id' | 'code'>) => Promise<void> | void;
  updateProject: (project: CrmProject) => Promise<void> | void;
  addKanbanTask: (task: Omit<CrmKanbanTask, 'id'>) => Promise<void> | void;
  moveKanbanTask: (id: string, col: KanbanColumn) => Promise<void> | void;
  deleteKanbanTask: (id: string) => Promise<void> | void;
  toggleDailyTask: (id: string) => Promise<void> | void;
  addDailyTask: (title: string, assignee: string, priority: 'high' | 'med' | 'low') => Promise<void> | void;
  addInvoice: (invoice: Omit<CrmInvoice, 'id' | 'number'>) => Promise<void> | void;
  updateInvoiceStatus: (id: string, status: CrmInvoice['status']) => Promise<void> | void;
  addQuote: (quote: Omit<CrmQuote, 'id' | 'number'>) => Promise<void> | void;
  updateQuoteStatus: (id: string, status: CrmQuote['status']) => Promise<void> | void;
  updateQuotePdf: (id: string, pdf: QuotePdfAttachment | undefined) => Promise<void> | void;
  uploadQuotePdfFile: (id: string, file: File) => Promise<void>;
  loadQuotePdfBlobUrl: (quote: CrmQuote) => Promise<string>;
  convertQuoteToInvoice: (quoteId: string) => Promise<void> | void;
  addCampaign: (campaign: Omit<CrmCampaign, 'id'>) => Promise<void> | void;
  toggleCampaignStatus: (id: string) => Promise<void> | void;
  addTeamMember: (member: Omit<CrmMember, 'id'>) => Promise<void> | void;
  updateSettings: (settings: AgencySettings) => Promise<void> | void;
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
    const parsed = JSON.parse(raw) as Partial<CrmData>;
    const merged = { ...INITIAL_CRM_DATA, ...parsed };
    if (Array.isArray(parsed.clients)) {
      merged.clients = parsed.clients.map((c) => {
        if (c.ice) return c;
        const seedMatch = INITIAL_CRM_DATA.clients.find((s) => s.id === c.id);
        return { ...c, ice: seedMatch?.ice ?? '' };
      });
    }
    return merged;
  } catch {
    return INITIAL_CRM_DATA;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [backendInitialized, setBackendInitialized] = useState<boolean | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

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

  // Persist locally only when running in offline/local mode
  useEffect(() => {
    if (wf && !backendOnline) {
      try {
        localStorage.setItem(WF_STORAGE_KEY, JSON.stringify(wf));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [wf, backendOnline]);

  useEffect(() => {
    if (!backendOnline) {
      try {
        localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(crm));
      } catch {
        // ignore storage quota errors
      }
    }
  }, [crm, backendOnline]);

  // Bootstrap connection to Laravel API & restore existing Sanctum session
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const statusRes = await apiRequest<{ initialized: boolean }>('/api/auth/status', {
          skipAuth: true,
        });
        if (!active) return;
        setBackendOnline(true);
        setBackendInitialized(Boolean(statusRes.initialized));

        const token = getStoredToken();
        if (token) {
          try {
            const meRes = await apiRequest<{ data: ApiUserRecord }>('/api/auth/me');
            const hydrated = await hydrateWorkspaceFromApi(meRes.data, getMondayISO(new Date()));
            if (!active) return;
            setWf(hydrated.wf);
            if (hydrated.crm) setCrm(hydrated.crm);
            setCurrentUserId(meRes.data.id);
            setCurrentPageState(meRes.data.role === 'team' ? 'wf-dashboard' : 'crm-dashboard');
          } catch {
            setStoredToken(null);
            if (!active) return;
            setCurrentUserId(null);
          }
        }
      } catch (err) {
        if (!(err instanceof ApiNetworkError) && active) {
          setBackendOnline(true);
        } else if (active) {
          setBackendOnline(false);
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  // Re-fetch weekly goals & remarks whenever weekISO shifts in online mode
  useEffect(() => {
    if (!backendOnline || !currentUser || !getStoredToken()) return;
    let active = true;

    const syncWeek = async () => {
      try {
        const [goalsRes, remRes] = await Promise.all([
          apiRequest<{ data: { week_iso: string; scope: string; body: string }[] }>(
            `/api/workflow/goals?week_iso=${encodeURIComponent(weekISO)}`
          ),
          apiRequest<{ data: { week_iso: string; user_id: number; body: string }[] }>(
            `/api/workflow/remarks?week_iso=${encodeURIComponent(weekISO)}`
          ),
        ]);
        if (!active) return;
        setWf((prev) => {
          if (!prev) return prev;
          const nextGoals = { ...prev.goals };
          for (const g of goalsRes.data) {
            nextGoals[`${String(g.week_iso).slice(0, 10)}|${g.scope}`] = g.body;
          }
          const nextRem = { ...prev.rem };
          for (const r of remRes.data) {
            nextRem[`${String(r.week_iso).slice(0, 10)}|${r.user_id}`] = r.body;
          }
          return { ...prev, goals: nextGoals, rem: nextRem };
        });
      } catch {
        // ignore transient week sync failure
      }
    };

    void syncWeek();
    return () => {
      active = false;
    };
  }, [weekISO, backendOnline, currentUser?.id]);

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

  const refreshActivities = async () => {
    if (!backendOnline || !getStoredToken()) return;
    try {
      const res = await apiRequest<{ data: Parameters<typeof mapApiActivity>[0][] }>(
        '/api/activities?limit=15'
      );
      setCrm((prev) => ({
        ...prev,
        activities: res.data.map(mapApiActivity),
      }));
    } catch {
      // ignore non-critical feed refresh errors
    }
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

  // Offline helpers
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
    if (backendOnline) {
      const res = await apiRequest<{ message: string; token: string; user: ApiUserRecord }>(
        '/api/auth/setup-ceo',
        {
          method: 'POST',
          body: { name, email, password },
          skipAuth: true,
        }
      );
      setStoredToken(res.token);
      setBackendInitialized(true);
      const hydrated = await hydrateWorkspaceFromApi(res.user, weekISO);
      setWf(hydrated.wf);
      if (hydrated.crm) setCrm(hydrated.crm);
      setCurrentUserId(res.user.id);
      setCurrentPageState('crm-dashboard');
      notify(res.message, 'success');
      return;
    }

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
    if (backendOnline) {
      const res = await apiRequest<{ message: string; token: string; user: ApiUserRecord }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: { email, password },
          skipAuth: true,
        }
      );
      setStoredToken(res.token);
      setBackendInitialized(true);
      const hydrated = await hydrateWorkspaceFromApi(res.user, weekISO);
      setWf(hydrated.wf);
      if (hydrated.crm) setCrm(hydrated.crm);
      setCurrentUserId(res.user.id);
      setCurrentPageState(res.user.role === 'team' ? 'wf-dashboard' : 'crm-dashboard');
      notify(res.message, 'success');
      return;
    }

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
    if (backendOnline && backendInitialized) {
      const demoEmail =
        role === 'ceo'
          ? 'ceo@skaii.service'
          : role === 'ro'
          ? 'ro@skaii.service'
          : 'mohamed@skaii.service';
      await login(demoEmail, 'SkaiiDemo2026!');
      return;
    }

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
    if (backendOnline && getStoredToken()) {
      void apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
      setStoredToken(null);
      setWf(null);
      setCrm(INITIAL_CRM_DATA);
    }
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
    if (backendOnline) {
      const res = await apiRequest<{ message: string; data: ApiUserRecord }>('/api/users', {
        method: 'POST',
        body: {
          name: input.name,
          email: input.email,
          password: input.password,
          role: input.role,
          dept: input.role === 'team' ? input.dept : null,
        },
      });
      setWf((prev) =>
        prev ? { ...prev, users: [...prev.users, mapApiUser(res.data)] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const editUser = async (input: {
    id: number;
    name: string;
    email: string;
    dept: Department | '';
    role?: UserRole;
    on?: number;
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{ message: string; data: ApiUserRecord }>(
        `/api/users/${input.id}`,
        {
          method: 'PATCH',
          body: {
            name: input.name,
            email: input.email,
            role: input.role,
            dept: input.role === 'team' || input.dept ? input.dept : null,
            is_active: input.on !== undefined ? input.on === 1 : undefined,
          },
        }
      );
      const updated = mapApiUser(res.data);
      setWf((prev) =>
        prev
          ? { ...prev, users: prev.users.map((u) => (u.id === input.id ? updated : u)) }
          : prev
      );
      notify(res.message, 'success');
      return;
    }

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
    if (backendOnline) {
      const res = await apiRequest<{ message: string }>(`/api/users/${id}/password`, {
        method: 'PATCH',
        body: { password },
      });
      notify(res.message, 'success');
      return;
    }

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
    if (backendOnline) {
      const res = await apiRequest<{ message: string }>('/api/auth/password', {
        method: 'PATCH',
        body: {
          current_password: oldPw,
          password: newPw,
          password_confirmation: newPw,
        },
      });
      notify(res.message, 'success');
      return;
    }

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

  const saveGoal = async (deptOrGlobal: string, body: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: { week_iso: string; scope: string; body: string } }>(
          '/api/workflow/goals',
          {
            method: 'PUT',
            body: { week_iso: weekISO, scope: deptOrGlobal, body },
          }
        );
        const key = `${String(res.data.week_iso).slice(0, 10)}|${res.data.scope}`;
        setWf((prev) =>
          prev ? { ...prev, goals: { ...prev.goals, [key]: res.data.body } } : prev
        );
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur enregistrement objectif', 'error');
      }
      return;
    }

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

  const publishMessage = async (input: {
    title: string;
    body: string;
    links: string;
    audiences: string[];
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiMessage>[0];
      }>('/api/workflow/messages', {
        method: 'POST',
        body: {
          week_iso: weekISO,
          title: input.title,
          body: input.body,
          links: input.links,
          audiences: input.audiences,
        },
      });
      setWf((prev) =>
        prev ? { ...prev, msgs: [mapApiMessage(res.data), ...prev.msgs] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const replyToMessage = async (mid: number, body: string) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiReply>[0];
      }>(`/api/workflow/messages/${mid}/reply`, {
        method: 'POST',
        body: { body },
      });
      setWf((prev) =>
        prev ? { ...prev, replies: [...prev.replies, mapApiReply(res.data)] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const sendPrivateMessage = async (personId: number, body: string) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiPrivateMessage>[0];
      }>('/api/workflow/private-messages', {
        method: 'POST',
        body: { collaborator_id: personId, body },
      });
      setWf((prev) =>
        prev ? { ...prev, priv: [...prev.priv, mapApiPrivateMessage(res.data)] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const saveSpace = async (input: {
    id?: number;
    kind: 'project' | 'group';
    name: string;
    desc: string;
    members: number[];
  }) => {
    if (backendOnline) {
      const path = input.id ? `/api/workflow/spaces/${input.id}` : '/api/workflow/spaces';
      const method = input.id ? 'PUT' : 'POST';
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiSpace>[0];
      }>(path, {
        method,
        body: {
          kind: input.kind,
          name: input.name,
          description: input.desc,
          members: input.members,
        },
      });
      const mapped = mapApiSpace(res.data);
      setWf((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          spaces: input.id
            ? prev.spaces.map((s) => (s.id === input.id ? mapped : s))
            : [...prev.spaces, mapped],
        };
      });
      notify(res.message, 'success');
      return;
    }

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

  const addResource = async (input: {
    title: string;
    url: string;
    cat: string;
    vis: string;
    desc: string;
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiResource>[0];
      }>('/api/workflow/resources', {
        method: 'POST',
        body: {
          title: input.title,
          url: input.url,
          category: input.cat,
          visibility: input.vis,
          description: input.desc,
        },
      });
      setWf((prev) =>
        prev ? { ...prev, res: [mapApiResource(res.data), ...prev.res] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const disableResource = async (id: number) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string }>(
          `/api/workflow/resources/${id}/disable`,
          { method: 'PATCH' }
        );
        setWf((prev) =>
          prev ? { ...prev, res: prev.res.map((r) => (r.id === id ? { ...r, on: 0 } : r)) } : prev
        );
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur', 'error');
      }
      return;
    }

    requireRole('ceo', 'ro');
    setWf((prev) =>
      prev
        ? { ...prev, res: prev.res.map((r) => (r.id === id ? { ...r, on: 0 } : r)) }
        : prev
    );
    notify('Ressource retirée.');
  };

  const createWorkflowTask = async (input: {
    uid: number;
    title: string;
    detail: string;
    due: string;
    sp: number[];
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiTask>[0];
      }>('/api/workflow/tasks', {
        method: 'POST',
        body: {
          week_iso: weekISO,
          user_id: input.uid,
          title: input.title,
          detail: input.detail,
          due_date: input.due,
          space_ids: input.sp,
        },
      });
      setWf((prev) =>
        prev ? { ...prev, tasks: [...prev.tasks, mapApiTask(res.data)] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const updateTaskSpaces = async (taskId: number, sp: number[]) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiTask>[0];
      }>(`/api/workflow/tasks/${taskId}/spaces`, {
        method: 'PATCH',
        body: { space_ids: sp },
      });
      const updated = mapApiTask(res.data);
      setWf((prev) =>
        prev
          ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)) }
          : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const createTemplate = async (input: {
    uid: number;
    title: string;
    detail: string;
    sp: number[];
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiTemplate>[0];
      }>('/api/workflow/templates', {
        method: 'POST',
        body: {
          user_id: input.uid,
          title: input.title,
          detail: input.detail,
          space_ids: input.sp,
        },
      });
      setWf((prev) =>
        prev ? { ...prev, tpl: [...prev.tpl, mapApiTemplate(res.data)] } : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const disableTemplate = async (id: number) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string }>(
          `/api/workflow/templates/${id}/disable`,
          { method: 'PATCH' }
        );
        setWf((prev) =>
          prev ? { ...prev, tpl: prev.tpl.map((t) => (t.id === id ? { ...t, on: 0 } : t)) } : prev
        );
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur', 'error');
      }
      return;
    }

    requireRole('ceo', 'ro');
    setWf((prev) =>
      prev
        ? { ...prev, tpl: prev.tpl.map((t) => (t.id === id ? { ...t, on: 0 } : t)) }
        : prev
    );
    notify('Modèle désactivé.');
  };

  const generateWeeklyTasks = async () => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{
          message: string;
          data: Parameters<typeof mapApiTask>[0][];
        }>('/api/workflow/templates/generate-weekly', {
          method: 'POST',
          body: { week_iso: weekISO },
        });
        const newTasks = res.data.map(mapApiTask);
        if (newTasks.length > 0) {
          setWf((prev) => (prev ? { ...prev, tasks: [...prev.tasks, ...newTasks] } : prev));
        }
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur génération hebdomadaire', 'error');
      }
      return;
    }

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

  const submitWorkflowTask = async (input: {
    id: number;
    links: string;
    note: string;
    review: boolean;
    status: WorkflowTaskStatus;
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiTask>[0];
      }>(`/api/workflow/tasks/${input.id}/submit`, {
        method: 'PATCH',
        body: {
          links: input.links,
          note: input.note,
          review: input.review,
          status: input.status,
        },
      });
      const updated = mapApiTask(res.data);
      setWf((prev) =>
        prev
          ? { ...prev, tasks: prev.tasks.map((t) => (t.id === input.id ? updated : t)) }
          : prev
      );
      notify(res.message, 'success');
      return;
    }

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

  const validateWorkflowTask = async (input: {
    id: number;
    status: 'done' | 'correction';
    feedback: string;
  }) => {
    if (backendOnline) {
      const res = await apiRequest<{
        message: string;
        data: Parameters<typeof mapApiTask>[0];
      }>(`/api/workflow/tasks/${input.id}/validate`, {
        method: 'PATCH',
        body: { status: input.status, feedback: input.feedback },
      });
      const updated = mapApiTask(res.data);
      setWf((prev) =>
        prev
          ? { ...prev, tasks: prev.tasks.map((t) => (t.id === input.id ? updated : t)) }
          : prev
      );
      notify(res.message, input.status === 'done' ? 'success' : 'warning');
      return;
    }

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

  const saveWeeklyRemark = async (body: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{
          message: string;
          data: { week_iso: string; user_id: number; body: string };
        }>('/api/workflow/remarks', {
          method: 'PUT',
          body: { week_iso: weekISO, body },
        });
        const key = `${String(res.data.week_iso).slice(0, 10)}|${res.data.user_id}`;
        setWf((prev) =>
          prev ? { ...prev, rem: { ...prev.rem, [key]: res.data.body } } : prev
        );
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur', 'error');
      }
      return;
    }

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
    if (backendOnline && getStoredToken()) {
      void apiRequest<Record<string, unknown>>('/api/backup/export')
        .then((payload) => {
          const blob = new Blob([JSON.stringify(payload, null, 2)], {
            type: 'application/json',
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `skaii-crm-mysql-backup-${todayISO()}.json`;
          a.click();
          URL.revokeObjectURL(url);
          notify('Sauvegarde MySQL JSON téléchargée.', 'success');
        })
        .catch((err) => {
          notify(err instanceof Error ? err.message : 'Erreur export', 'error');
        });
      return;
    }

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

  const addClient = async (client: Omit<CrmClient, 'id' | 'createdAt'>): Promise<boolean> => {
    const cleanIce = client.ice.trim();
    if (!/^\d+$/.test(cleanIce)) {
      notify('Le numéro ICE est obligatoire et doit contenir uniquement des chiffres.', 'error');
      return false;
    }

    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiClientRecord }>('/api/clients', {
          method: 'POST',
          body: {
            name: client.name,
            ice: cleanIce,
            email: client.email,
            phone: client.phone,
            sector: client.sector,
            services: client.services,
            owner_name: client.owner,
            owner_initials: client.ownerInitials,
            owner_color: client.ownerColor,
            monthly_revenue: client.monthlyRevenue,
            status: client.status,
            loyalty: client.loyalty,
            city: client.city,
            notes: client.notes,
          },
        });
        const created = mapApiClient(res.data);
        setCrm((prev) => ({
          ...prev,
          clients: [created, ...prev.clients],
        }));
        void refreshActivities();
        notify(res.message, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création client', 'error');
        return false;
      }
    }

    const created: CrmClient = {
      ...client,
      ice: cleanIce,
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
    return true;
  };

  const updateClient = async (client: CrmClient): Promise<boolean> => {
    const cleanIce = client.ice.trim();
    if (!/^\d+$/.test(cleanIce)) {
      notify('Le numéro ICE est obligatoire et doit contenir uniquement des chiffres.', 'error');
      return false;
    }

    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiClientRecord }>(
          `/api/clients/${client.id}`,
          {
            method: 'PUT',
            body: {
              name: client.name,
              ice: cleanIce,
              email: client.email,
              phone: client.phone,
              sector: client.sector,
              services: client.services,
              owner_name: client.owner,
              owner_initials: client.ownerInitials,
              owner_color: client.ownerColor,
              monthly_revenue: client.monthlyRevenue,
              status: client.status,
              loyalty: client.loyalty,
              city: client.city,
              notes: client.notes,
            },
          }
        );
        const updated = mapApiClient(res.data);
        setCrm((prev) => ({
          ...prev,
          clients: prev.clients.map((c) => (c.id === client.id ? updated : c)),
        }));
        notify(res.message, 'success');
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour client', 'error');
        return false;
      }
    }

    setCrm((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === client.id ? { ...client, ice: cleanIce } : c
      ),
    }));
    notify(`Fiche "${client.name}" mise à jour.`, 'success');
    return true;
  };

  const deleteClient = async (id: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string }>(`/api/clients/${id}`, {
          method: 'DELETE',
        });
        setCrm((prev) => ({
          ...prev,
          clients: prev.clients.filter((c) => c.id !== id),
        }));
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur suppression client', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
    notify('Client supprimé.');
  };

  const addDeal = async (deal: Omit<CrmDeal, 'id'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiDealRecord }>('/api/deals', {
          method: 'POST',
          body: {
            company: deal.company,
            value: deal.value,
            stage: deal.stage,
            service: deal.service,
            days_in_stage: deal.daysInStage,
            owner: deal.owner,
            probability: deal.probability,
            contact: deal.contact,
            notes: deal.notes,
          },
        });
        setCrm((prev) => ({
          ...prev,
          deals: [mapApiDeal(res.data), ...prev.deals],
        }));
        void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création opportunité', 'error');
      }
      return;
    }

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

  const moveDealStage = async (id: string, stage: PipelineStage) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiDealRecord }>(
          `/api/deals/${id}/stage`,
          {
            method: 'PATCH',
            body: { stage },
          }
        );
        const updated = mapApiDeal(res.data);
        setCrm((prev) => ({
          ...prev,
          deals: prev.deals.map((d) => (d.id === id ? updated : d)),
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur déplacement opportunité', 'error');
      }
      return;
    }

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

  const updateDeal = async (deal: CrmDeal) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiDealRecord }>(
          `/api/deals/${deal.id}`,
          {
            method: 'PUT',
            body: {
              company: deal.company,
              value: deal.value,
              stage: deal.stage,
              service: deal.service,
              days_in_stage: deal.daysInStage,
              owner: deal.owner,
              probability: deal.probability,
              contact: deal.contact,
              notes: deal.notes,
            },
          }
        );
        const updated = mapApiDeal(res.data);
        setCrm((prev) => ({
          ...prev,
          deals: prev.deals.map((d) => (d.id === deal.id ? updated : d)),
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour opportunité', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === deal.id ? deal : d)),
    }));
    notify('Opportunité mise à jour.', 'success');
  };

  const deleteDeal = async (id: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string }>(`/api/deals/${id}`, {
          method: 'DELETE',
        });
        setCrm((prev) => ({
          ...prev,
          deals: prev.deals.filter((d) => d.id !== id),
        }));
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur suppression opportunité', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d.id !== id),
    }));
    notify('Opportunité supprimée.');
  };

  const addProject = async (project: Omit<CrmProject, 'id' | 'code'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiProjectRecord }>(
          '/api/projects',
          {
            method: 'POST',
            body: {
              title: project.title,
              client_name: project.clientName,
              service: project.service,
              team: project.team,
              deadline: project.deadline,
              progress: project.progress,
              budget: project.budget,
              status: project.status,
              description: project.description,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          projects: [mapApiProject(res.data), ...prev.projects],
        }));
        void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création projet', 'error');
      }
      return;
    }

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

  const updateProject = async (project: CrmProject) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiProjectRecord }>(
          `/api/projects/${project.id}`,
          {
            method: 'PUT',
            body: {
              code: project.code,
              title: project.title,
              client_name: project.clientName,
              service: project.service,
              team: project.team,
              deadline: project.deadline,
              progress: project.progress,
              budget: project.budget,
              status: project.status,
              description: project.description,
            },
          }
        );
        const updated = mapApiProject(res.data);
        setCrm((prev) => ({
          ...prev,
          projects: prev.projects.map((p) => (p.id === project.id ? updated : p)),
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour projet', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? project : p)),
    }));
    notify('Projet mis à jour.', 'success');
  };

  const addKanbanTask = async (task: Omit<CrmKanbanTask, 'id'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiKanbanTaskRecord }>(
          '/api/kanban-tasks',
          {
            method: 'POST',
            body: {
              title: task.title,
              client_name: task.clientName,
              service: task.service,
              priority: task.priority,
              column_name: task.column,
              assignee: task.assignee,
              due_date: task.dueDate,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          kanbanTasks: [mapApiKanbanTask(res.data), ...prev.kanbanTasks],
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création tâche', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      kanbanTasks: [{ ...task, id: `kt-${Date.now()}` }, ...prev.kanbanTasks],
    }));
    notify('Tâche ajoutée au Kanban.', 'success');
  };

  const moveKanbanTask = async (id: string, col: KanbanColumn) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ data: ApiKanbanTaskRecord }>(
          `/api/kanban-tasks/${id}/column`,
          {
            method: 'PATCH',
            body: { column_name: col },
          }
        );
        const updated = mapApiKanbanTask(res.data);
        setCrm((prev) => ({
          ...prev,
          kanbanTasks: prev.kanbanTasks.map((t) => (t.id === id ? updated : t)),
        }));
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur déplacement Kanban', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      kanbanTasks: prev.kanbanTasks.map((t) =>
        t.id === id ? { ...t, column: col } : t
      ),
    }));
  };

  const deleteKanbanTask = async (id: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string }>(`/api/kanban-tasks/${id}`, {
          method: 'DELETE',
        });
        setCrm((prev) => ({
          ...prev,
          kanbanTasks: prev.kanbanTasks.filter((t) => t.id !== id),
        }));
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur suppression tâche', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      kanbanTasks: prev.kanbanTasks.filter((t) => t.id !== id),
    }));
    notify('Tâche supprimée.');
  };

  const toggleDailyTask = async (id: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ data: ApiDailyTaskRecord }>(
          `/api/daily-tasks/${id}/toggle`,
          { method: 'PATCH' }
        );
        const updated = mapApiDailyTask(res.data);
        setCrm((prev) => ({
          ...prev,
          dailyTasks: prev.dailyTasks.map((t) => (t.id === id ? updated : t)),
        }));
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) =>
        t.id === id ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const addDailyTask = async (
    title: string,
    assignee: string,
    priority: 'high' | 'med' | 'low'
  ) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiDailyTaskRecord }>(
          '/api/daily-tasks',
          {
            method: 'POST',
            body: { title, assignee, priority },
          }
        );
        setCrm((prev) => ({
          ...prev,
          dailyTasks: [mapApiDailyTask(res.data), ...prev.dailyTasks],
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur ajout tâche', 'error');
      }
      return;
    }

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

  const addInvoice = async (invoice: Omit<CrmInvoice, 'id' | 'number'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiInvoiceRecord }>(
          '/api/invoices',
          {
            method: 'POST',
            body: {
              client_name: invoice.clientName,
              services: invoice.services,
              amount_ht: invoice.amountHT,
              tva_rate: invoice.tvaRate,
              issue_date: invoice.issueDate,
              due_date: invoice.dueDate,
              status: invoice.status,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          invoices: [mapApiInvoice(res.data), ...prev.invoices],
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création facture', 'error');
      }
      return;
    }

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

  const updateInvoiceStatus = async (id: string, status: CrmInvoice['status']) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiInvoiceRecord }>(
          `/api/invoices/${id}/status`,
          {
            method: 'PATCH',
            body: { status },
          }
        );
        const updated = mapApiInvoice(res.data);
        setCrm((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => (i.id === id ? updated : i)),
        }));
        if (status === 'paid') void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour facture', 'error');
      }
      return;
    }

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

  const uploadQuotePdfFile = async (id: string, file: File) => {
    if (backendOnline) {
      const formData = new FormData();
      formData.append('pdf', file);
      const res = await apiRequest<{ message: string; data: ApiQuoteRecord }>(
        `/api/quotes/${id}/debut-pdf`,
        {
          method: 'POST',
          body: formData,
        }
      );
      const updated = mapApiQuote(res.data);
      setCrm((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) => (q.id === id ? updated : q)),
      }));
      notify(res.message, 'success');
      return;
    }

    const pdf = await readQuotePdfFile(file);
    await updateQuotePdf(id, pdf);
  };

  const addQuote = async (quote: Omit<CrmQuote, 'id' | 'number'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiQuoteRecord }>(
          '/api/quotes',
          {
            method: 'POST',
            body: {
              client_name: quote.clientName,
              services: quote.services,
              amount: quote.amount,
              created_label: quote.createdAt,
              valid_until: quote.validUntil,
              status: quote.status,
            },
          }
        );
        let created = mapApiQuote(res.data);
        setCrm((prev) => ({
          ...prev,
          quotes: [created, ...prev.quotes],
        }));

        if (quote.debutPdf?.file) {
          await uploadQuotePdfFile(created.id, quote.debutPdf.file);
        } else {
          notify(res.message, 'success');
        }
        void refreshActivities();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création devis', 'error');
      }
      return;
    }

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

  const updateQuoteStatus = async (id: string, status: CrmQuote['status']) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiQuoteRecord }>(
          `/api/quotes/${id}/status`,
          {
            method: 'PATCH',
            body: { status },
          }
        );
        const updated = mapApiQuote(res.data);
        setCrm((prev) => ({
          ...prev,
          quotes: prev.quotes.map((q) => (q.id === id ? updated : q)),
        }));
        if (status === 'accepted') void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour devis', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === id ? { ...q, status } : q)),
    }));
    notify(
      status === 'accepted' ? 'Devis accepté.' : 'Statut devis mis à jour.',
      'success'
    );
  };

  const updateQuotePdf = async (id: string, pdf: QuotePdfAttachment | undefined) => {
    if (backendOnline) {
      try {
        if (!pdf) {
          const res = await apiRequest<{ message: string; data: ApiQuoteRecord }>(
            `/api/quotes/${id}/debut-pdf`,
            { method: 'DELETE' }
          );
          const updated = mapApiQuote(res.data);
          setCrm((prev) => ({
            ...prev,
            quotes: prev.quotes.map((q) => (q.id === id ? updated : q)),
          }));
          notify(res.message);
          return;
        }
        if (pdf.file) {
          await uploadQuotePdfFile(id, pdf.file);
          return;
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur PDF devis', 'error');
        return;
      }
    }

    setCrm((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === id ? { ...q, debutPdf: pdf } : q)),
    }));
    notify(
      pdf ? `PDF « ${pdf.name} » enregistré dans Début.` : 'Fichier PDF retiré.',
      pdf ? 'success' : 'default'
    );
  };

  const loadQuotePdfBlobUrl = async (quote: CrmQuote): Promise<string> => {
    const rawUrl = quote.debutPdf?.dataUrl ?? '';
    if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
      return rawUrl;
    }
    return fetchAuthorizedBlobUrl(rawUrl || `/api/quotes/${quote.id}/debut-pdf`);
  };

  const convertQuoteToInvoice = async (quoteId: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{
          message: string;
          data: { quote: ApiQuoteRecord; invoice: ApiInvoiceRecord };
        }>(`/api/quotes/${quoteId}/convert`, { method: 'POST' });

        const updatedQuote = mapApiQuote(res.data.quote);
        const createdInvoice = mapApiInvoice(res.data.invoice);

        setCrm((prev) => ({
          ...prev,
          quotes: prev.quotes.map((q) => (q.id === quoteId ? updatedQuote : q)),
          invoices: [createdInvoice, ...prev.invoices],
        }));
        void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur conversion devis', 'error');
      }
      return;
    }

    const quote = crm.quotes.find((q) => q.id === quoteId);
    if (!quote) return;
    const tvaRate = crm.settings.tvaRate;
    const amountHT = Math.round(quote.amount / (1 + tvaRate / 100));
    await addInvoice({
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
    await updateQuoteStatus(quoteId, 'accepted');
  };

  const addCampaign = async (campaign: Omit<CrmCampaign, 'id'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiCampaignRecord }>(
          '/api/campaigns',
          {
            method: 'POST',
            body: {
              name: campaign.name,
              client_name: campaign.clientName,
              platform: campaign.platform,
              budget: campaign.budget,
              spent: campaign.spent,
              impressions: campaign.impressions,
              clicks: campaign.clicks,
              conversions: campaign.conversions,
              roas: campaign.roas,
              status: campaign.status,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          campaigns: [mapApiCampaign(res.data), ...prev.campaigns],
        }));
        void refreshActivities();
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur création campagne', 'error');
      }
      return;
    }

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

  const toggleCampaignStatus = async (id: string) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiCampaignRecord }>(
          `/api/campaigns/${id}/toggle`,
          { method: 'PATCH' }
        );
        const updated = mapApiCampaign(res.data);
        setCrm((prev) => ({
          ...prev,
          campaigns: prev.campaigns.map((c) => (c.id === id ? updated : c)),
        }));
        notify(res.message);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur mise à jour campagne', 'error');
      }
      return;
    }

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

  const addTeamMember = async (member: Omit<CrmMember, 'id'>) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiMemberRecord }>(
          '/api/members',
          {
            method: 'POST',
            body: {
              initials: member.initials,
              name: member.name,
              role: member.role,
              department: member.department,
              color: member.color,
              stat_label: member.statLabel,
              stat_value: member.statValue,
              email: member.email,
              contract_type: member.type,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          teamMembers: [...prev.teamMembers, mapApiMember(res.data)],
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur ajout membre', 'error');
      }
      return;
    }

    setCrm((prev) => ({
      ...prev,
      teamMembers: [...prev.teamMembers, { ...member, id: `tm-${Date.now()}` }],
    }));
    notify(`Membre "${member.name}" ajouté à l’équipe.`, 'success');
  };

  const updateSettings = async (settings: AgencySettings) => {
    if (backendOnline) {
      try {
        const res = await apiRequest<{ message: string; data: ApiSettingsRecord }>(
          '/api/settings',
          {
            method: 'PUT',
            body: {
              agency_name: settings.agencyName,
              email: settings.email,
              phone: settings.phone,
              address: settings.address,
              ice: settings.ice,
              currency: settings.currency,
              tva_rate: settings.tvaRate,
              invoice_prefix: settings.invoicePrefix,
              quote_prefix: settings.quotePrefix,
              payment_delay_days: settings.paymentDelayDays,
              rib: settings.rib,
              legal_mentions: settings.legalMentions,
              notify_new_client: settings.notifications.newClient,
              notify_payment_received: settings.notifications.paymentReceived,
              notify_overdue_invoice: settings.notifications.overdueInvoice,
              notify_weekly_report: settings.notifications.weeklyReport,
              two_factor_enabled: settings.twoFactorEnabled,
            },
          }
        );
        setCrm((prev) => ({
          ...prev,
          settings: mapApiSettings(res.data),
        }));
        notify(res.message, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Erreur sauvegarde paramètres', 'error');
      }
      return;
    }

    setCrm((prev) => ({ ...prev, settings }));
    notify('Paramètres de la plateforme sauvegardés.', 'success');
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        backendOnline,
        backendInitialized,
        authChecking,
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
        updateQuotePdf,
        uploadQuotePdfFile,
        loadQuotePdfBlobUrl,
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
