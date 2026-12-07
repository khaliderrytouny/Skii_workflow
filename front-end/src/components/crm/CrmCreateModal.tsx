import React, { useState } from 'react';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { KanbanColumn, PipelineStage, QuotePdfAttachment } from '../../types';
import { formatFileSize, getInitials, readQuotePdfFile } from '../../utils/workflow';
import { Button, FormField, inputCls, Modal } from '../ui/Primitives';

export type CrmModalKind =
  | 'client'
  | 'deal'
  | 'project'
  | 'kanban'
  | 'invoice'
  | 'quote'
  | 'campaign'
  | 'member'
  | null;

const SERVICE_TAGS = [
  'SEO/SEM',
  'Google Ads',
  'Meta Ads',
  'Social Media',
  'Web Dev',
  'Branding',
  'Vidéo',
  'Email',
  'Content',
];

export const CrmCreateModal: React.FC<{
  kind: CrmModalKind;
  onClose: () => void;
}> = ({ kind, onClose }) => {
  const {
    crm,
    addClient,
    addDeal,
    addProject,
    addKanbanTask,
    addInvoice,
    addQuote,
    addCampaign,
    addTeamMember,
    notify,
  } = useApp();

  // Client
  const [cName, setCName] = useState('');
  const [cIce, setCIce] = useState('');
  const [cSector, setCSector] = useState('Hôtellerie');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('+212 6');
  const [cRev, setCRev] = useState(15000);
  const [cOwner, setCOwner] = useState('Yasmine Benali');
  const [cServices, setCServices] = useState<string[]>(['SEO/SEM']);
  const [cNotes, setCNotes] = useState('');

  // Deal
  const [dCompany, setDCompany] = useState('');
  const [dVal, setDVal] = useState(35000);
  const [dStage, setDStage] = useState<PipelineStage>('prospect');
  const [dService, setDService] = useState('SEO');
  const [dContact, setDContact] = useState('');

  // Project
  const [pTitle, setPTitle] = useState('');
  const [pClient, setPClient] = useState(crm.clients[0]?.name ?? '');
  const [pService, setPService] = useState('Web + SEO');
  const [pBudget, setPBudget] = useState(25000);
  const [pDeadline, setPDeadline] = useState('30 juin 2026');

  // Kanban Task
  const [kTitle, setKTitle] = useState('');
  const [kClient, setKClient] = useState(crm.clients[0]?.name ?? '');
  const [kService, setKService] = useState('SEO');
  const [kPriority, setKPriority] = useState<'high' | 'med' | 'low'>('med');
  const [kCol, setKCol] = useState<KanbanColumn>('todo');

  // Invoice / Quote
  const [fClient, setFClient] = useState(crm.clients[0]?.name ?? '');
  const [fAmount, setFAmount] = useState(20000);
  const [fService, setFService] = useState('Web + SEO');
  const [fDue, setFDue] = useState('15 juin 2026');
  const [fDebutPdf, setFDebutPdf] = useState<QuotePdfAttachment | undefined>(undefined);

  // Campaign
  const [mName, setMName] = useState('');
  const [mClient, setMClient] = useState(crm.clients[0]?.name ?? '');
  const [mPlat, setMPlat] = useState<'Meta' | 'Google' | 'LinkedIn'>('Meta');
  const [mBudget, setMBudget] = useState(10000);

  // Member
  const [memName, setMemName] = useState('');
  const [memRole, setMemRole] = useState('Content Writer');
  const [memDept, setMemDept] = useState('Blog & SEO');
  const [memEmail, setMemEmail] = useState('');
  const [memType, setMemType] = useState<'CDI' | 'Freelance'>('CDI');

  React.useEffect(() => {
    if (!kind) return;
    const defaultClient = crm.clients[0]?.name ?? '';
    setCName('');
    setCIce('');
    setCEmail('');
    setCNotes('');
    setDCompany('');
    setDContact('');
    setPTitle('');
    setPClient(defaultClient);
    setKTitle('');
    setKClient(defaultClient);
    setFClient(defaultClient);
    setFDebutPdf(undefined);
    setMName('');
    setMClient(defaultClient);
    setMemName('');
    setMemEmail('');
  }, [kind, crm.clients]);

  if (!kind) return null;

  const titles: Record<NonNullable<CrmModalKind>, string> = {
    client: 'Nouveau Client',
    deal: 'Nouvelle Opportunité',
    project: 'Nouveau Projet',
    kanban: 'Nouvelle Tâche Kanban',
    invoice: 'Nouvelle Facture',
    quote: 'Nouveau Devis',
    campaign: 'Nouvelle Campagne',
    member: 'Nouveau Membre',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'client') {
      const ok = await addClient({
        name: cName,
        ice: cIce,
        sector: cSector,
        email: cEmail,
        phone: cPhone,
        monthlyRevenue: cRev,
        owner: cOwner,
        ownerInitials: getInitials(cOwner),
        ownerColor: '#1d4ed8',
        services: cServices,
        status: 'active',
        loyalty: 5,
        city: 'Casablanca',
        notes: cNotes,
      });
      if (!ok) return;
    } else if (kind === 'deal') {
      addDeal({
        company: dCompany,
        value: dVal,
        stage: dStage,
        service: dService,
        daysInStage: 0,
        owner: cOwner,
        probability: 30,
        contact: dContact || 'Direction',
        notes: '',
      });
    } else if (kind === 'project') {
      addProject({
        title: pTitle,
        clientName: pClient,
        service: pService,
        team: [{ initials: 'YB', color: '#1d4ed8', name: 'Yasmine Benali' }],
        deadline: pDeadline,
        progress: 10,
        budget: pBudget,
        status: 'active',
        description: '',
      });
    } else if (kind === 'kanban') {
      addKanbanTask({
        title: kTitle,
        clientName: kClient,
        service: kService,
        priority: kPriority,
        column: kCol,
        assignee: cOwner,
        dueDate: '28 mai',
      });
    } else if (kind === 'invoice') {
      addInvoice({
        clientName: fClient,
        services: [fService],
        amountHT: fAmount,
        tvaRate: crm.settings.tvaRate,
        issueDate: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        dueDate: fDue,
        status: 'pending',
      });
    } else if (kind === 'quote') {
      addQuote({
        clientName: fClient,
        services: [fService],
        amount: fAmount,
        createdAt: new Date().toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        validUntil: fDue,
        status: 'pending',
        debutPdf: fDebutPdf,
      });
    } else if (kind === 'campaign') {
      addCampaign({
        name: mName,
        clientName: mClient,
        platform: mPlat,
        budget: mBudget,
        spent: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        roas: 4.0,
        status: 'active',
      });
    } else if (kind === 'member') {
      addTeamMember({
        initials: getInitials(memName),
        name: memName,
        role: memRole,
        department: memDept,
        color: '#1d4ed8',
        statLabel: 'Projets',
        statValue: '0',
        email: memEmail,
        type: memType,
      });
    }
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={titles[kind]}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {kind === 'client' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Nom / Société">
                <input
                  className={inputCls}
                  placeholder="Ex: Atlas Pharma SARL"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Secteur">
                <select
                  className={inputCls}
                  value={cSector}
                  onChange={(e) => setCSector(e.target.value)}
                >
                  <option>Hôtellerie</option>
                  <option>Immobilier</option>
                  <option>Santé</option>
                  <option>Tech/SaaS</option>
                  <option>E-Commerce</option>
                  <option>Automobile</option>
                  <option>Autre</option>
                </select>
              </FormField>
              <FormField label="ICE (Obligatoire) *">
                <input
                  className={`${inputCls} font-code`}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="Ex: 002849102000048"
                  value={cIce}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => setCIce(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Email">
                <input
                  className={inputCls}
                  type="email"
                  placeholder="contact@client.ma"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Téléphone">
                <input
                  className={inputCls}
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                />
              </FormField>
              <FormField label="Budget Mensuel (MAD)">
                <input
                  className={inputCls}
                  type="number"
                  value={cRev}
                  onChange={(e) => setCRev(Number(e.target.value))}
                />
              </FormField>
              <FormField label="Responsable">
                <select
                  className={inputCls}
                  value={cOwner}
                  onChange={(e) => setCOwner(e.target.value)}
                >
                  <option>Yasmine Benali</option>
                  <option>Karim Barradi</option>
                  <option>Mohamed Alami</option>
                  <option>Sara Amrani</option>
                </select>
              </FormField>
            </div>
            <FormField label="Services">
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_TAGS.map((s) => {
                  const active = cServices.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setCServices((prev) =>
                          active ? prev.filter((x) => x !== s) : [...prev, s]
                        )
                      }
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'border-[var(--bg-invert)] bg-[var(--bg-invert)] text-[var(--text-invert)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </FormField>
            <FormField label="Notes">
              <textarea
                className={inputCls}
                rows={2}
                value={cNotes}
                onChange={(e) => setCNotes(e.target.value)}
              />
            </FormField>
          </>
        )}

        {kind === 'deal' && (
          <>
            <FormField label="Entreprise">
              <input
                className={inputCls}
                value={dCompany}
                onChange={(e) => setDCompany(e.target.value)}
                required
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Montant (MAD)">
                <input
                  className={inputCls}
                  type="number"
                  value={dVal}
                  onChange={(e) => setDVal(Number(e.target.value))}
                  required
                />
              </FormField>
              <FormField label="Étape">
                <select
                  className={inputCls}
                  value={dStage}
                  onChange={(e) => setDStage(e.target.value as PipelineStage)}
                >
                  <option value="prospect">Prospect</option>
                  <option value="qualifie">Qualifié</option>
                  <option value="proposition">Proposition</option>
                  <option value="negociation">Négociation</option>
                </select>
              </FormField>
              <FormField label="Service principal">
                <input
                  className={inputCls}
                  value={dService}
                  onChange={(e) => setDService(e.target.value)}
                />
              </FormField>
              <FormField label="Contact">
                <input
                  className={inputCls}
                  value={dContact}
                  onChange={(e) => setDContact(e.target.value)}
                />
              </FormField>
            </div>
          </>
        )}

        {kind === 'project' && (
          <>
            <FormField label="Nom du projet">
              <input
                className={inputCls}
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                required
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Client">
                <input
                  className={inputCls}
                  value={pClient}
                  onChange={(e) => setPClient(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Type de service">
                <input
                  className={inputCls}
                  value={pService}
                  onChange={(e) => setPService(e.target.value)}
                />
              </FormField>
              <FormField label="Budget (MAD)">
                <input
                  className={inputCls}
                  type="number"
                  value={pBudget}
                  onChange={(e) => setPBudget(Number(e.target.value))}
                />
              </FormField>
              <FormField label="Deadline">
                <input
                  className={inputCls}
                  value={pDeadline}
                  onChange={(e) => setPDeadline(e.target.value)}
                />
              </FormField>
            </div>
          </>
        )}

        {kind === 'kanban' && (
          <>
            <FormField label="Intitulé de la tâche">
              <input
                className={inputCls}
                value={kTitle}
                onChange={(e) => setKTitle(e.target.value)}
                required
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Client">
                <input
                  className={inputCls}
                  value={kClient}
                  onChange={(e) => setKClient(e.target.value)}
                />
              </FormField>
              <FormField label="Service">
                <input
                  className={inputCls}
                  value={kService}
                  onChange={(e) => setKService(e.target.value)}
                />
              </FormField>
              <FormField label="Priorité">
                <select
                  className={inputCls}
                  value={kPriority}
                  onChange={(e) =>
                    setKPriority(e.target.value as 'high' | 'med' | 'low')
                  }
                >
                  <option value="high">Urgent</option>
                  <option value="med">Moyen</option>
                  <option value="low">Bas</option>
                </select>
              </FormField>
              <FormField label="Colonne">
                <select
                  className={inputCls}
                  value={kCol}
                  onChange={(e) => setKCol(e.target.value as KanbanColumn)}
                >
                  <option value="todo">À faire</option>
                  <option value="doing">En cours</option>
                  <option value="review">En review</option>
                  <option value="done">Terminé</option>
                </select>
              </FormField>
            </div>
          </>
        )}

        {(kind === 'invoice' || kind === 'quote') && (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Client / Prospect">
              <input
                className={inputCls}
                value={fClient}
                onChange={(e) => setFClient(e.target.value)}
                required
              />
            </FormField>
            <FormField
              label={
                kind === 'invoice'
                  ? `Montant HT (${crm.settings.currency})`
                  : `Montant (${crm.settings.currency})`
              }
            >
              <input
                className={inputCls}
                type="number"
                value={fAmount}
                onChange={(e) => setFAmount(Number(e.target.value))}
                required
              />
            </FormField>
            <FormField label="Prestation">
              <input
                className={inputCls}
                value={fService}
                onChange={(e) => setFService(e.target.value)}
              />
            </FormField>
            <FormField label={kind === 'invoice' ? 'Échéance' : 'Validité'}>
              <input
                className={inputCls}
                value={fDue}
                onChange={(e) => setFDue(e.target.value)}
              />
            </FormField>
            {kind === 'quote' && (
              <div className="sm:col-span-2">
                <FormField label="Début — Fichier PDF">
                  {fDebutPdf ? (
                    <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                        <span className="truncate font-medium">
                          {fDebutPdf.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                          ({formatFileSize(fDebutPdf.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFDebutPdf(undefined)}
                        className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--accent-red-soft)] hover:text-[var(--accent-red)]"
                        title="Retirer le fichier"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]">
                      <Upload className="h-4 w-4" />
                      <span>Importer un fichier PDF (max 3 Mo)</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          try {
                            const pdf = await readQuotePdfFile(file);
                            setFDebutPdf({ ...pdf, file });
                          } catch (err) {
                            notify(
                              err instanceof Error
                                ? err.message
                                : 'Erreur import PDF',
                              'error'
                            );
                          }
                        }}
                      />
                    </label>
                  )}
                </FormField>
              </div>
            )}
          </div>
        )}

        {kind === 'campaign' && (
          <>
            <FormField label="Nom de la campagne">
              <input
                className={inputCls}
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                required
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField label="Client">
                <input
                  className={inputCls}
                  value={mClient}
                  onChange={(e) => setMClient(e.target.value)}
                />
              </FormField>
              <FormField label="Plateforme">
                <select
                  className={inputCls}
                  value={mPlat}
                  onChange={(e) =>
                    setMPlat(e.target.value as 'Meta' | 'Google' | 'LinkedIn')
                  }
                >
                  <option value="Meta">Meta Ads</option>
                  <option value="Google">Google Ads</option>
                  <option value="LinkedIn">LinkedIn Ads</option>
                </select>
              </FormField>
              <FormField label="Budget / mois">
                <input
                  className={inputCls}
                  type="number"
                  value={mBudget}
                  onChange={(e) => setMBudget(Number(e.target.value))}
                />
              </FormField>
            </div>
          </>
        )}

        {kind === 'member' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Nom complet">
              <input
                className={inputCls}
                value={memName}
                onChange={(e) => setMemName(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Poste">
              <input
                className={inputCls}
                value={memRole}
                onChange={(e) => setMemRole(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Pôle / Département">
              <input
                className={inputCls}
                value={memDept}
                onChange={(e) => setMemDept(e.target.value)}
              />
            </FormField>
            <FormField label="Email">
              <input
                className={inputCls}
                type="email"
                value={memEmail}
                onChange={(e) => setMemEmail(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Contrat">
              <select
                className={inputCls}
                value={memType}
                onChange={(e) =>
                  setMemType(e.target.value as 'CDI' | 'Freelance')
                }
              >
                <option value="CDI">CDI</option>
                <option value="Freelance">Freelance</option>
              </select>
            </FormField>
          </div>
        )}

        <div className="hairline-t flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit">Créer ›</Button>
        </div>
      </form>
    </Modal>
  );
};
