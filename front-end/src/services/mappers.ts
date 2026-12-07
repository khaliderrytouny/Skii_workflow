import { INITIAL_CRM_DATA } from '../data/seed';
import type {
  AgencySettings,
  CrmActivity,
  CrmCampaign,
  CrmClient,
  CrmDailyTask,
  CrmData,
  CrmDeal,
  CrmInvoice,
  CrmKanbanTask,
  CrmMember,
  CrmProject,
  CrmQuote,
  Department,
  UserRole,
  WorkflowData,
  WorkflowMsg,
  WorkflowPrivateMsg,
  WorkflowReply,
  WorkflowResource,
  WorkflowSpace,
  WorkflowTask,
  WorkflowTemplate,
  WorkflowUser,
} from '../types';
import { apiRequest } from './api';

export interface ApiUserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  dept: Department | null;
  is_active: boolean;
}

interface ApiSpaceRecord {
  id: number;
  kind: 'project' | 'group';
  name: string;
  description: string | null;
  is_active: boolean;
  members?: { id: number; name: string; email: string; role: UserRole; dept: Department | null }[];
}

interface ApiGoalRecord {
  id: number;
  week_iso: string;
  scope: string;
  body: string;
}

interface ApiTemplateRecord {
  id: number;
  user_id: number;
  title: string;
  detail: string | null;
  is_active: boolean;
  spaces?: { id: number }[];
}

interface ApiTaskRecord {
  id: number;
  week_iso: string;
  user_id: number;
  template_id: number | null;
  title: string;
  detail: string | null;
  due_date: string;
  status: WorkflowTask['st'];
  links: string | null;
  note: string | null;
  feedback: string | null;
  user?: ApiUserRecord;
  spaces?: { id: number }[];
}

interface ApiReplyRecord {
  id: number;
  message_id: number;
  user_id: number;
  body: string;
  created_at: string;
  user?: ApiUserRecord;
}

interface ApiMessageRecord {
  id: number;
  week_iso: string;
  from_user_id: number;
  title: string;
  body: string;
  links: string | null;
  audience_label: string;
  published_at: string;
  sender?: ApiUserRecord;
  recipients?: ApiUserRecord[];
  replies?: ApiReplyRecord[];
}

interface ApiResourceRecord {
  id: number;
  title: string;
  category: string;
  url: string;
  description: string | null;
  visibility: string;
  is_active: boolean;
}

interface ApiPrivateMessageRecord {
  id: number;
  collaborator_id: number;
  from_user_id: number;
  body: string;
  created_at: string;
  collaborator?: ApiUserRecord;
  sender?: ApiUserRecord;
}

interface ApiRemarkRecord {
  week_iso: string;
  user_id: number;
  body: string;
}

export interface ApiClientRecord {
  id: number;
  name: string;
  ice: string;
  email: string;
  phone: string | null;
  sector: string;
  services: string[];
  owner_name: string;
  owner_initials: string;
  owner_color: string;
  monthly_revenue: number;
  status: CrmClient['status'];
  loyalty: number;
  city: string | null;
  notes: string | null;
  created_at?: string;
}

export interface ApiDealRecord {
  id: number;
  company: string;
  value: number;
  stage: CrmDeal['stage'];
  service: string;
  days_in_stage: number;
  owner: string;
  probability: number;
  contact: string | null;
  notes: string | null;
}

export interface ApiProjectRecord {
  id: number;
  code: string;
  title: string;
  client_name: string;
  service: string;
  team: { initials: string; color: string; name: string }[];
  deadline: string | null;
  progress: number;
  budget: number;
  status: CrmProject['status'];
  description: string | null;
}

export interface ApiKanbanTaskRecord {
  id: number;
  title: string;
  client_name: string;
  service: string;
  priority: CrmKanbanTask['priority'];
  column_name: CrmKanbanTask['column'];
  assignee: string;
  due_date: string | null;
}

export interface ApiDailyTaskRecord {
  id: number;
  title: string;
  assignee: string;
  scheduled_time: string;
  priority: CrmDailyTask['priority'];
  done: boolean;
}

export interface ApiQuoteRecord {
  id: number;
  number: string;
  client_name: string;
  services: string[];
  amount: number;
  created_label: string;
  valid_until: string;
  status: CrmQuote['status'];
  debut_pdf_name: string | null;
  debut_pdf_size: number | null;
  debut_pdf_uploaded_at: string | null;
  debut_pdf_url: string | null;
}

export interface ApiInvoiceRecord {
  id: number;
  number: string;
  client_name: string;
  services: string[];
  amount_ht: number;
  tva_rate: number;
  issue_date: string;
  due_date: string;
  status: CrmInvoice['status'];
}

export interface ApiCampaignRecord {
  id: number;
  name: string;
  client_name: string;
  platform: CrmCampaign['platform'];
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  status: CrmCampaign['status'];
}

export interface ApiMemberRecord {
  id: number;
  initials: string;
  name: string;
  role: string;
  department: string;
  color: string;
  stat_label: string;
  stat_value: string;
  email: string;
  contract_type: CrmMember['type'];
}

interface ApiActivityRecord {
  id: number;
  title: string;
  detail: string;
  time_label: string;
  tone: CrmActivity['tone'];
  icon: CrmActivity['icon'];
}

export interface ApiSettingsRecord {
  agency_name: string;
  email: string;
  phone: string;
  address: string;
  ice: string;
  currency: AgencySettings['currency'];
  tva_rate: number;
  invoice_prefix: string;
  quote_prefix: string;
  payment_delay_days: number;
  rib: string;
  legal_mentions: string;
  notify_new_client: boolean;
  notify_payment_received: boolean;
  notify_overdue_invoice: boolean;
  notify_weekly_report: boolean;
  two_factor_enabled: boolean;
}

function formatIsoFR(raw: string | null | undefined): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function mapApiUser(u: ApiUserRecord): WorkflowUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    h: '',
    role: u.role,
    dept: u.dept ?? '',
    on: u.is_active ? 1 : 0,
  };
}

export function mapApiSpace(s: ApiSpaceRecord): WorkflowSpace {
  return {
    id: s.id,
    kind: s.kind,
    name: s.name,
    desc: s.description ?? '',
    m: (s.members ?? []).map((m) => m.id),
    on: s.is_active ? 1 : 0,
  };
}

export function mapApiTemplate(t: ApiTemplateRecord): WorkflowTemplate {
  return {
    id: t.id,
    uid: t.user_id,
    title: t.title,
    detail: t.detail ?? '',
    on: t.is_active ? 1 : 0,
    sp: (t.spaces ?? []).map((s) => s.id),
  };
}

export function mapApiTask(t: ApiTaskRecord): WorkflowTask {
  return {
    id: t.id,
    w: String(t.week_iso).slice(0, 10),
    uid: t.user_id,
    title: t.title,
    detail: t.detail ?? '',
    due: String(t.due_date).slice(0, 10),
    st: t.status,
    links: t.links ?? '',
    note: t.note ?? '',
    fb: t.feedback ?? '',
    tpl: t.template_id ?? 0,
    sp: (t.spaces ?? []).map((s) => s.id),
  };
}

export function mapApiMessage(m: ApiMessageRecord): WorkflowMsg {
  return {
    id: m.id,
    w: String(m.week_iso).slice(0, 10),
    from: m.from_user_id,
    title: m.title,
    body: m.body,
    links: m.links ?? '',
    aud: m.audience_label,
    rec: (m.recipients ?? []).map((r) => r.id),
    at: formatIsoFR(m.published_at),
  };
}

export function mapApiReply(r: ApiReplyRecord): WorkflowReply {
  return {
    id: r.id,
    mid: r.message_id,
    uid: r.user_id,
    body: r.body,
    at: formatIsoFR(r.created_at),
  };
}

export function mapApiResource(r: ApiResourceRecord): WorkflowResource {
  return {
    id: r.id,
    title: r.title,
    cat: r.category,
    url: r.url,
    desc: r.description ?? '',
    vis: r.visibility,
    on: r.is_active ? 1 : 0,
  };
}

export function mapApiPrivateMessage(p: ApiPrivateMessageRecord): WorkflowPrivateMsg {
  return {
    id: p.id,
    uid: p.collaborator_id,
    from: p.from_user_id,
    body: p.body,
    at: formatIsoFR(p.created_at),
  };
}

export function mapApiClient(c: ApiClientRecord): CrmClient {
  return {
    id: String(c.id),
    name: c.name,
    ice: c.ice,
    email: c.email,
    phone: c.phone ?? '',
    sector: c.sector,
    services: c.services ?? [],
    owner: c.owner_name,
    ownerInitials: c.owner_initials,
    ownerColor: c.owner_color,
    monthlyRevenue: Number(c.monthly_revenue ?? 0),
    status: c.status,
    loyalty: Number(c.loyalty ?? 5),
    city: c.city ?? '',
    notes: c.notes ?? '',
    createdAt: c.created_at ? String(c.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

export function mapApiDeal(d: ApiDealRecord): CrmDeal {
  return {
    id: String(d.id),
    company: d.company,
    value: Number(d.value ?? 0),
    stage: d.stage,
    service: d.service,
    daysInStage: Number(d.days_in_stage ?? 0),
    owner: d.owner,
    probability: Number(d.probability ?? 25),
    contact: d.contact ?? '',
    notes: d.notes ?? '',
  };
}

export function mapApiProject(p: ApiProjectRecord): CrmProject {
  return {
    id: String(p.id),
    code: p.code,
    title: p.title,
    clientName: p.client_name,
    service: p.service,
    team: p.team ?? [],
    deadline: p.deadline ?? '',
    progress: Number(p.progress ?? 0),
    budget: Number(p.budget ?? 0),
    status: p.status,
    description: p.description ?? '',
  };
}

export function mapApiKanbanTask(t: ApiKanbanTaskRecord): CrmKanbanTask {
  return {
    id: String(t.id),
    title: t.title,
    clientName: t.client_name,
    service: t.service,
    priority: t.priority,
    column: t.column_name,
    assignee: t.assignee,
    dueDate: t.due_date ?? '',
  };
}

export function mapApiDailyTask(t: ApiDailyTaskRecord): CrmDailyTask {
  return {
    id: String(t.id),
    title: t.title,
    assignee: t.assignee,
    time: t.scheduled_time,
    priority: t.priority,
    done: Boolean(t.done),
  };
}

export function mapApiQuote(q: ApiQuoteRecord): CrmQuote {
  return {
    id: String(q.id),
    number: q.number,
    clientName: q.client_name,
    services: q.services ?? [],
    amount: Number(q.amount ?? 0),
    createdAt: q.created_label,
    validUntil: q.valid_until,
    status: q.status,
    debutPdf: q.debut_pdf_name
      ? {
          name: q.debut_pdf_name,
          size: Number(q.debut_pdf_size ?? 0),
          dataUrl: q.debut_pdf_url ?? `/api/quotes/${q.id}/debut-pdf`,
          uploadedAt: formatIsoFR(q.debut_pdf_uploaded_at),
        }
      : undefined,
  };
}

export function mapApiInvoice(i: ApiInvoiceRecord): CrmInvoice {
  return {
    id: String(i.id),
    number: i.number,
    clientName: i.client_name,
    services: i.services ?? [],
    amountHT: Number(i.amount_ht ?? 0),
    tvaRate: Number(i.tva_rate ?? 20),
    issueDate: i.issue_date,
    dueDate: i.due_date,
    status: i.status,
  };
}

export function mapApiCampaign(c: ApiCampaignRecord): CrmCampaign {
  return {
    id: String(c.id),
    name: c.name,
    clientName: c.client_name,
    platform: c.platform,
    budget: Number(c.budget ?? 0),
    spent: Number(c.spent ?? 0),
    impressions: Number(c.impressions ?? 0),
    clicks: Number(c.clicks ?? 0),
    conversions: Number(c.conversions ?? 0),
    roas: Number(c.roas ?? 0),
    status: c.status,
  };
}

export function mapApiMember(m: ApiMemberRecord): CrmMember {
  return {
    id: String(m.id),
    initials: m.initials,
    name: m.name,
    role: m.role,
    department: m.department,
    color: m.color,
    statLabel: m.stat_label,
    statValue: m.stat_value,
    email: m.email,
    type: m.contract_type,
  };
}

export function mapApiActivity(a: ApiActivityRecord): CrmActivity {
  return {
    id: String(a.id),
    title: a.title,
    detail: a.detail,
    time: a.time_label,
    tone: a.tone,
    icon: a.icon,
  };
}

export function mapApiSettings(s: ApiSettingsRecord): AgencySettings {
  return {
    agencyName: s.agency_name,
    email: s.email,
    phone: s.phone,
    address: s.address,
    ice: s.ice,
    currency: s.currency,
    tvaRate: Number(s.tva_rate ?? 20),
    invoicePrefix: s.invoice_prefix,
    quotePrefix: s.quote_prefix,
    paymentDelayDays: Number(s.payment_delay_days ?? 15),
    rib: s.rib,
    legalMentions: s.legal_mentions,
    notifications: {
      newClient: Boolean(s.notify_new_client),
      paymentReceived: Boolean(s.notify_payment_received),
      overdueInvoice: Boolean(s.notify_overdue_invoice),
      weeklyReport: Boolean(s.notify_weekly_report),
    },
    twoFactorEnabled: Boolean(s.two_factor_enabled),
  };
}

/**
 * Hydrate full Workflow V2.2 and (for managers) Studio CRM state from Laravel API.
 */
export async function hydrateWorkspaceFromApi(
  authUser: ApiUserRecord,
  weekISO: string
): Promise<{ wf: WorkflowData; crm: CrmData | null }> {
  const isMgr = authUser.role === 'ceo' || authUser.role === 'ro';

  const [spacesRes, goalsRes, tasksRes, msgsRes, resRes, privRes, remRes, usersRes, tplRes] =
    await Promise.all([
      apiRequest<{ data: ApiSpaceRecord[] }>('/api/workflow/spaces'),
      apiRequest<{ data: ApiGoalRecord[] }>(`/api/workflow/goals?week_iso=${encodeURIComponent(weekISO)}`),
      apiRequest<{ data: ApiTaskRecord[] }>('/api/workflow/tasks'),
      apiRequest<{ data: ApiMessageRecord[] }>('/api/workflow/messages'),
      apiRequest<{ data: ApiResourceRecord[] }>('/api/workflow/resources'),
      apiRequest<{ data: ApiPrivateMessageRecord[] }>('/api/workflow/private-messages'),
      apiRequest<{ data: ApiRemarkRecord[] }>(`/api/workflow/remarks?week_iso=${encodeURIComponent(weekISO)}`),
      isMgr ? apiRequest<{ data: ApiUserRecord[] }>('/api/users') : Promise.resolve(null),
      isMgr ? apiRequest<{ data: ApiTemplateRecord[] }>('/api/workflow/templates') : Promise.resolve(null),
    ]);

  // Build deduplicated user lookup even for collaborator accounts (who don't call GET /api/users)
  const userMap = new Map<number, WorkflowUser>();
  userMap.set(authUser.id, mapApiUser(authUser));
  if (usersRes) {
    for (const u of usersRes.data) {
      userMap.set(u.id, mapApiUser(u));
    }
  } else {
    for (const sp of spacesRes.data) {
      for (const m of sp.members ?? []) {
        userMap.set(m.id, mapApiUser({ ...m, is_active: true }));
      }
    }
    for (const msg of msgsRes.data) {
      if (msg.sender) userMap.set(msg.sender.id, mapApiUser({ ...msg.sender, is_active: true }));
      for (const rec of msg.recipients ?? []) {
        userMap.set(rec.id, mapApiUser({ ...rec, is_active: true }));
      }
    }
    for (const pm of privRes.data) {
      if (pm.sender) userMap.set(pm.sender.id, mapApiUser({ ...pm.sender, is_active: true }));
      if (pm.collaborator) userMap.set(pm.collaborator.id, mapApiUser({ ...pm.collaborator, is_active: true }));
    }
    for (const t of tasksRes.data) {
      if (t.user) userMap.set(t.user.id, mapApiUser({ ...t.user, is_active: true }));
    }
  }

  const goals: Record<string, string> = {};
  for (const g of goalsRes.data) {
    goals[`${String(g.week_iso).slice(0, 10)}|${g.scope}`] = g.body;
  }

  const rem: Record<string, string> = {};
  for (const r of remRes.data) {
    rem[`${String(r.week_iso).slice(0, 10)}|${r.user_id}`] = r.body;
  }

  const replies: WorkflowReply[] = [];
  const msgs: WorkflowMsg[] = msgsRes.data.map((m) => {
    for (const rep of m.replies ?? []) {
      replies.push(mapApiReply(rep));
    }
    return mapApiMessage(m);
  });

  const wf: WorkflowData = {
    n: 1000,
    users: [...userMap.values()],
    goals,
    msgs,
    replies,
    tpl: (tplRes?.data ?? []).map(mapApiTemplate),
    tasks: tasksRes.data.map(mapApiTask),
    rem,
    spaces: spacesRes.data.map(mapApiSpace),
    res: resRes.data.map(mapApiResource),
    priv: privRes.data.map(mapApiPrivateMessage),
  };

  if (!isMgr) {
    return { wf, crm: null };
  }

  const [
    clientsRes,
    dealsRes,
    projectsRes,
    kanbanRes,
    dailyRes,
    quotesRes,
    invoicesRes,
    campaignsRes,
    membersRes,
    activitiesRes,
    settingsRes,
  ] = await Promise.all([
    apiRequest<{ data: ApiClientRecord[] }>('/api/clients?per_page=100'),
    apiRequest<{ data: ApiDealRecord[] }>('/api/deals?per_page=100'),
    apiRequest<{ data: ApiProjectRecord[] }>('/api/projects?per_page=100'),
    apiRequest<{ data: ApiKanbanTaskRecord[] }>('/api/kanban-tasks?per_page=100'),
    apiRequest<{ data: ApiDailyTaskRecord[] }>('/api/daily-tasks'),
    apiRequest<{ data: ApiQuoteRecord[] }>('/api/quotes?per_page=100'),
    apiRequest<{ data: ApiInvoiceRecord[] }>('/api/invoices?per_page=100'),
    apiRequest<{ data: ApiCampaignRecord[] }>('/api/campaigns?per_page=100'),
    apiRequest<{ data: ApiMemberRecord[] }>('/api/members'),
    apiRequest<{ data: ApiActivityRecord[] }>('/api/activities?limit=15'),
    apiRequest<{ data: ApiSettingsRecord }>('/api/settings'),
  ]);

  const crm: CrmData = {
    ...INITIAL_CRM_DATA,
    clients: clientsRes.data.map(mapApiClient),
    deals: dealsRes.data.map(mapApiDeal),
    projects: projectsRes.data.map(mapApiProject),
    kanbanTasks: kanbanRes.data.map(mapApiKanbanTask),
    dailyTasks: dailyRes.data.map(mapApiDailyTask),
    quotes: quotesRes.data.map(mapApiQuote),
    invoices: invoicesRes.data.map(mapApiInvoice),
    campaigns: campaignsRes.data.map(mapApiCampaign),
    teamMembers: membersRes.data.map(mapApiMember),
    activities: activitiesRes.data.map(mapApiActivity),
    settings: mapApiSettings(settingsRes.data),
  };

  return { wf, crm };
}
