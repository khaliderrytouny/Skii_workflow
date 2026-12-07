export type UserRole = 'ceo' | 'ro' | 'team';

export type Department =
  | 'Social Media'
  | 'Blog & SEO'
  | 'Infographie'
  | 'Développement'
  | 'Audiovisuel';

export type WorkflowTaskStatus =
  | 'todo'
  | 'doing'
  | 'review'
  | 'correction'
  | 'blocked'
  | 'done';

export interface WorkflowUser {
  id: number;
  name: string;
  email: string;
  h: string;
  role: UserRole;
  dept: Department | '';
  on: number;
}

export interface WorkflowMsg {
  id: number;
  w: string;
  from: number;
  title: string;
  body: string;
  links: string;
  aud: string;
  rec: number[];
  at: string;
}

export interface WorkflowReply {
  id: number;
  mid: number;
  uid: number;
  body: string;
  at: string;
}

export interface WorkflowTemplate {
  id: number;
  uid: number;
  title: string;
  detail: string;
  on: number;
  sp: number[];
}

export interface WorkflowTask {
  id: number;
  w: string;
  uid: number;
  title: string;
  detail: string;
  due: string;
  st: WorkflowTaskStatus;
  links: string;
  note: string;
  fb: string;
  tpl: number;
  sp: number[];
}

export interface WorkflowSpace {
  id: number;
  kind: 'project' | 'group';
  name: string;
  desc: string;
  m: number[];
  on: number;
}

export interface WorkflowResource {
  id: number;
  title: string;
  cat: string;
  url: string;
  desc: string;
  vis: string;
  on: number;
}

export interface WorkflowPrivateMsg {
  id: number;
  uid: number;
  from: number;
  body: string;
  at: string;
}

export interface WorkflowData {
  n: number;
  users: WorkflowUser[];
  goals: Record<string, string>;
  msgs: WorkflowMsg[];
  replies: WorkflowReply[];
  tpl: WorkflowTemplate[];
  tasks: WorkflowTask[];
  rem: Record<string, string>;
  spaces: WorkflowSpace[];
  res: WorkflowResource[];
  priv: WorkflowPrivateMsg[];
}

export type CrmClientStatus = 'active' | 'pending' | 'paused' | 'prospect';

export interface CrmClient {
  id: string;
  name: string;
  ice: string;
  email: string;
  phone: string;
  sector: string;
  services: string[];
  owner: string;
  ownerInitials: string;
  ownerColor: string;
  monthlyRevenue: number;
  status: CrmClientStatus;
  loyalty: number;
  notes: string;
  city: string;
  createdAt: string;
}

export type PipelineStage =
  | 'prospect'
  | 'qualifie'
  | 'proposition'
  | 'negociation'
  | 'gagne'
  | 'perdu';

export interface CrmDeal {
  id: string;
  company: string;
  value: number;
  stage: PipelineStage;
  service: string;
  daysInStage: number;
  owner: string;
  probability: number;
  contact: string;
  notes: string;
}

export interface CrmProject {
  id: string;
  code: string;
  title: string;
  clientName: string;
  service: string;
  team: { initials: string; color: string; name: string }[];
  deadline: string;
  progress: number;
  budget: number;
  status: 'active' | 'pending' | 'late' | 'done';
  description: string;
}

export type KanbanColumn = 'todo' | 'doing' | 'review' | 'done';

export interface CrmKanbanTask {
  id: string;
  title: string;
  clientName: string;
  service: string;
  priority: 'high' | 'med' | 'low';
  column: KanbanColumn;
  assignee: string;
  dueDate: string;
}

export interface CrmDailyTask {
  id: string;
  title: string;
  assignee: string;
  time: string;
  priority: 'high' | 'med' | 'low';
  done: boolean;
}

export interface CrmInvoice {
  id: string;
  number: string;
  clientName: string;
  services: string[];
  amountHT: number;
  tvaRate: number;
  issueDate: string;
  dueDate: string;
  status: 'paid' | 'pending' | 'late';
}

export interface QuotePdfAttachment {
  name: string;
  size: number;
  dataUrl: string;
  uploadedAt: string;
  file?: File;
}

export interface CrmQuote {
  id: string;
  number: string;
  clientName: string;
  services: string[];
  amount: number;
  createdAt: string;
  validUntil: string;
  status: 'pending' | 'accepted' | 'expired';
  debutPdf?: QuotePdfAttachment;
}

export interface CrmCampaign {
  id: string;
  name: string;
  clientName: string;
  platform: 'Meta' | 'Google' | 'LinkedIn';
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  status: 'active' | 'pending' | 'paused';
}

export interface CrmMember {
  id: string;
  initials: string;
  name: string;
  role: string;
  department: string;
  color: string;
  statLabel: string;
  statValue: string;
  email: string;
  type: 'CDI' | 'Freelance';
}

export interface CrmActivity {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: 'green' | 'blue' | 'amber' | 'purple';
  icon: 'payment' | 'quote' | 'campaign' | 'prospect' | 'project';
}

export interface AgencySettings {
  agencyName: string;
  email: string;
  phone: string;
  address: string;
  ice: string;
  currency: 'MAD' | 'EUR' | 'USD';
  tvaRate: number;
  invoicePrefix: string;
  quotePrefix: string;
  paymentDelayDays: number;
  rib: string;
  legalMentions: string;
  notifications: {
    newClient: boolean;
    paymentReceived: boolean;
    overdueInvoice: boolean;
    weeklyReport: boolean;
  };
  twoFactorEnabled: boolean;
}

export interface CrmData {
  clients: CrmClient[];
  deals: CrmDeal[];
  projects: CrmProject[];
  kanbanTasks: CrmKanbanTask[];
  dailyTasks: CrmDailyTask[];
  invoices: CrmInvoice[];
  quotes: CrmQuote[];
  campaigns: CrmCampaign[];
  teamMembers: CrmMember[];
  activities: CrmActivity[];
  settings: AgencySettings;
}

export type AppPage =
  | 'wf-dashboard'
  | 'wf-messages'
  | 'wf-team'
  | 'wf-goals'
  | 'wf-tasks'
  | 'wf-recurring'
  | 'wf-projects'
  | 'wf-groups'
  | 'wf-review'
  | 'wf-drive'
  | 'wf-admin'
  | 'wf-private'
  | 'wf-reports'
  | 'wf-account'
  | 'crm-dashboard'
  | 'crm-pipeline'
  | 'crm-clients'
  | 'crm-projets'
  | 'crm-taches'
  | 'crm-facturation'
  | 'crm-devis'
  | 'crm-finance'
  | 'crm-marketing'
  | 'crm-rapports'
  | 'crm-equipe'
  | 'crm-parametres';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'warning' | 'error';
}
