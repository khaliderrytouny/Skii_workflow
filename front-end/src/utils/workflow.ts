import type {
  Department,
  QuotePdfAttachment,
  UserRole,
  WorkflowData,
  WorkflowResource,
  WorkflowSpace,
  WorkflowTask,
  WorkflowTaskStatus,
  WorkflowUser,
} from '../types';

export const WF_STORAGE_KEY = 'skaii_crm_workflow_v22';
export const CRM_STORAGE_KEY = 'skaii_crm_studio_v3';

export const DEPARTMENTS: Department[] = [
  'Social Media',
  'Blog & SEO',
  'Infographie',
  'Développement',
  'Audiovisuel',
];

export const TASK_STATUS_LABELS: Record<WorkflowTaskStatus, string> = {
  todo: 'À faire',
  doing: 'En cours',
  review: 'À valider',
  correction: 'À corriger',
  blocked: 'Bloquée',
  done: 'Validée',
};

export const RESOURCE_CATEGORIES = [
  'Entreprise',
  'Projets',
  'Brand Assets',
  'Knowledge',
  'Templates',
  'Veille stratégique',
  'Autres',
] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  ceo: 'CEO — Direction générale',
  ro: 'Responsable opérationnel',
  team: 'Collaborateur',
};

export function getMondayISO(input: Date | string = new Date()): string {
  const d = new Date(input);
  d.setHours(12, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d.toISOString().slice(0, 10);
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatDateFR(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowFR(): string {
  return new Date().toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function hashPassword(email: string, password: string): Promise<string> {
  const payload = `skaii|${email.toLowerCase().trim()}|${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(payload)
    );
    return [...new Uint8Array(buffer)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 5381;
  for (const ch of payload) {
    h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  }
  return `x${h}`;
}

export function validatePassword(pw: string): void {
  if (pw.length < 12 || pw.length > 72) {
    throw new Error('Mot de passe : 12 à 72 caractères requis.');
  }
}

export function validateEmail(email: string): void {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    throw new Error('Adresse email invalide.');
  }
}

export function isManager(user: WorkflowUser | null): boolean {
  return Boolean(user && user.role !== 'team');
}

export function getActiveCollaborators(data: WorkflowData): WorkflowUser[] {
  return data.users.filter((u) => u.role === 'team' && u.on === 1);
}

export function getUserName(data: WorkflowData, id: number): string {
  return data.users.find((u) => u.id === id)?.name ?? '—';
}

export function getUserDept(data: WorkflowData, uid: number): Department | '' {
  return data.users.find((u) => u.id === uid)?.dept ?? '';
}

export function getSpaceById(data: WorkflowData, id: number): WorkflowSpace | undefined {
  return data.spaces.find((s) => s.id === id);
}

export function getActiveSpaceMembers(data: WorkflowData, space: WorkflowSpace): number[] {
  const activeIds = new Set(getActiveCollaborators(data).map((u) => u.id));
  return space.m.filter((id) => activeIds.has(id));
}

export function getMySpaces(data: WorkflowData, user: WorkflowUser): WorkflowSpace[] {
  const mgr = isManager(user);
  return data.spaces.filter((s) => s.on === 1 && (mgr || s.m.includes(user.id)));
}

export function getVisibleTasks(
  data: WorkflowData,
  user: WorkflowUser,
  weekISO: string
): WorkflowTask[] {
  const mgr = isManager(user);
  return data.tasks.filter((t) => t.w === weekISO && (mgr || t.uid === user.id));
}

export function getPendingValidations(
  data: WorkflowData,
  user: WorkflowUser,
  weekISO: string
): WorkflowTask[] {
  if (!isManager(user)) return [];
  return getVisibleTasks(data, user, weekISO).filter((t) => {
    if (t.st !== 'review') return false;
    const dept = getUserDept(data, t.uid);
    return user.role === 'ceo' ? dept === 'Développement' : dept !== 'Développement';
  });
}

export function canValidateTask(
  data: WorkflowData,
  user: WorkflowUser,
  task: WorkflowTask
): boolean {
  if (task.st !== 'review') return false;
  const dept = getUserDept(data, task.uid);
  return (
    (user.role === 'ro' && dept !== 'Développement') ||
    (user.role === 'ceo' && dept === 'Développement')
  );
}

export function isTaskLate(task: WorkflowTask): boolean {
  return task.st !== 'done' && task.due < todayISO();
}

export function getVisibleResources(
  data: WorkflowData,
  user: WorkflowUser
): WorkflowResource[] {
  const mgr = isManager(user);
  const mySpaces = getMySpaces(data, user);
  return data.res.filter(
    (r) =>
      r.on === 1 &&
      (mgr ||
        r.vis === 'all' ||
        r.vis === `dept:${user.dept}` ||
        (r.vis.startsWith('space:') &&
          mySpaces.some((s) => `space:${s.id}` === r.vis)))
  );
}

export function formatCurrency(amount: number, currency: string = 'MAD'): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} ${currency}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const MAX_QUOTE_PDF_BYTES = 3 * 1024 * 1024;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/** Validate and read a PDF file into a persistent QuotePdfAttachment. */
export function readQuotePdfFile(file: File): Promise<QuotePdfAttachment> {
  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    return Promise.reject(
      new Error('Veuillez sélectionner un fichier au format PDF (.pdf).')
    );
  }
  if (file.size > MAX_QUOTE_PDF_BYTES) {
    return Promise.reject(
      new Error('Le fichier PDF dépasse la limite de 3 Mo pour le stockage local.')
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        name: file.name,
        size: file.size,
        dataUrl: String(reader.result),
        uploadedAt: nowFR(),
      });
    };
    reader.onerror = () => {
      reject(new Error('Impossible de lire le fichier PDF sélectionné.'));
    };
    reader.readAsDataURL(file);
  });
}
