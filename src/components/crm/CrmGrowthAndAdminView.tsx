import React, { useState } from 'react';
import { Pause, Play, Printer, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/workflow';
import {
  Button,
  Card,
  FormField,
  inputCls,
  ProgressBar,
  StatusBadge,
} from '../ui/Primitives';

export const CrmMarketingView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, toggleCampaignStatus } = useApp();
  const currency = crm.settings.currency;

  const metaBudget = crm.campaigns
    .filter((c) => c.platform === 'Meta')
    .reduce((a, c) => a + c.budget, 0);
  const googleBudget = crm.campaigns
    .filter((c) => c.platform === 'Google')
    .reduce((a, c) => a + c.budget, 0);
  const linkedinBudget = crm.campaigns
    .filter((c) => c.platform === 'LinkedIn')
    .reduce((a, c) => a + c.budget, 0);
  const avgRoas = crm.campaigns.length
    ? (
        crm.campaigns.reduce((a, c) => a + c.roas, 0) / crm.campaigns.length
      ).toFixed(1)
    : '4.8';

  return (
    <div className="animate-view space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-card border-t-[3px] border-t-[#1877f2] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Meta Ads Budget
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(metaBudget + 157000, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">32 campagnes actives</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[#ea4335] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Google Ads Budget
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(googleBudget + 124000, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">18 campagnes actives</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[#0a66c2] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            LinkedIn Ads Budget
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(linkedinBudget + 52000, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">7 campagnes actives</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-green)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            ROAS Moyen Global
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold text-[var(--accent-green)]">
            {avgRoas}x
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">Objectif : 4,0x ✓</div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={onOpenCreate}>
          + Nouvelle Campagne
        </Button>
      </div>

      <Card noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="hairline-b text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              <tr>
                <th className="px-5 py-3.5">Campagne</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Plateforme</th>
                <th className="px-4 py-3.5">Consommation</th>
                <th className="px-4 py-3.5">Impressions</th>
                <th className="px-4 py-3.5">Clics</th>
                <th className="px-4 py-3.5">Conv.</th>
                <th className="px-4 py-3.5">ROAS</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {crm.campaigns.map((c) => {
                const spentPct = c.budget ? Math.round((c.spent / c.budget) * 100) : 0;
                return (
                  <tr key={c.id} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="px-5 py-3.5 font-semibold">{c.name}</td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {c.clientName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          c.platform === 'Meta'
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300'
                            : c.platform === 'Google'
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                            : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {c.platform}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="w-28 space-y-1">
                        <div className="font-code text-[11px]">
                          {c.spent.toLocaleString('fr-FR')} /{' '}
                          {c.budget.toLocaleString('fr-FR')}
                        </div>
                        <ProgressBar value={spentPct} tone="blue" />
                      </div>
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs">
                      {c.impressions.toLocaleString('fr-FR')}
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs">
                      {c.clicks.toLocaleString('fr-FR')}
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs font-semibold">
                      {c.conversions}
                    </td>
                    <td
                      className={`font-code px-4 py-3.5 text-xs font-bold ${
                        c.roas >= 4.5
                          ? 'text-[var(--accent-green)]'
                          : 'text-[var(--accent-amber)]'
                      }`}
                    >
                      {c.roas.toFixed(1)}x
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        tone={
                          c.status === 'active'
                            ? 'green'
                            : c.status === 'pending'
                            ? 'amber'
                            : 'neutral'
                        }
                        label={
                          c.status === 'active'
                            ? 'Active'
                            : c.status === 'pending'
                            ? 'En cours'
                            : 'En pause'
                        }
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleCampaignStatus(c.id)}
                      >
                        {c.status === 'active' ? (
                          <>
                            <Pause className="h-3 w-3" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" /> Activer
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export const CrmReportsView: React.FC = () => {
  const { crm } = useApp();
  const currency = crm.settings.currency;

  const servicesPerf = [
    { name: 'Publicité & Google Ads', pct: 94, val: `312K ${currency}`, tone: 'green' as const },
    { name: 'SEO & SEM', pct: 75, val: `208K ${currency}`, tone: 'blue' as const },
    { name: 'Développement Web', pct: 58, val: `156K ${currency}`, tone: 'purple' as const },
    { name: 'Social Media', pct: 42, val: `104K ${currency}`, tone: 'amber' as const },
    { name: 'Prod. Vidéo', pct: 38, val: `100K ${currency}`, tone: 'red' as const },
    { name: 'Branding & Design', pct: 35, val: `96K ${currency}`, tone: 'dark' as const },
    { name: 'Email Marketing', pct: 22, val: `64K ${currency}`, tone: 'blue' as const },
  ];

  const salesPerf = [
    { initials: 'YB', name: 'Yasmine Benali', color: '#1d4ed8', pct: 88, val: '9 clients' },
    { initials: 'KB', name: 'Karim Barradi', color: '#6d28d9', pct: 72, val: '7 clients' },
    { initials: 'MA', name: 'Mohamed Alami', color: '#147a4b', pct: 60, val: '6 clients' },
    { initials: 'SA', name: 'Sara Amrani', color: '#b45309', pct: 50, val: '5 clients' },
  ];

  const sectorsPerf = [
    { name: 'Hôtellerie & Tourisme', pct: 82, share: '24%', tone: 'green' as const },
    { name: 'Immobilier', pct: 68, share: '19%', tone: 'blue' as const },
    { name: 'Santé & Pharma', pct: 50, share: '14%', tone: 'amber' as const },
    { name: 'Automobile', pct: 40, share: '11%', tone: 'purple' as const },
    { name: 'Tech & SaaS', pct: 36, share: '10%', tone: 'dark' as const },
    { name: 'E-Commerce', pct: 28, share: '8%', tone: 'red' as const },
  ];

  const keyMetrics = [
    { val: '3,4K', label: `${currency} / client / mois` },
    { val: '14,2', label: 'Mois rétention moy.' },
    { val: '34%', label: 'Conversion leads' },
    { val: '4,8x', label: 'ROAS moyen clients' },
    { val: '67%', label: 'Marge nette agence' },
    { val: '9,2', label: 'Score NPS moyen' },
  ];

  return (
    <div className="animate-view space-y-5">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-3.5 w-3.5" />
          Exporter / Imprimer PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Performance par Service">
          <div className="space-y-3.5">
            {servicesPerf.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <span className="w-40 truncate text-xs font-medium">{s.name}</span>
                <div className="flex-1">
                  <ProgressBar value={s.pct} tone={s.tone} />
                </div>
                <span className="font-code w-20 text-right text-xs font-semibold">
                  {s.val}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Performance par Commercial">
          <div className="space-y-3.5">
            {salesPerf.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <div className="flex w-40 items-center gap-2">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white"
                    style={{ backgroundColor: s.color }}
                  >
                    {s.initials}
                  </span>
                  <span className="truncate text-xs font-medium">{s.name}</span>
                </div>
                <div className="flex-1">
                  <ProgressBar value={s.pct} tone="green" />
                </div>
                <span className="font-code w-20 text-right text-xs font-semibold">
                  {s.val}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Secteurs les plus rentables">
          <div className="space-y-3.5">
            {sectorsPerf.map((s) => (
              <div key={s.name} className="flex items-center gap-3">
                <span className="w-40 truncate text-xs font-medium">{s.name}</span>
                <div className="flex-1">
                  <ProgressBar value={s.pct} tone={s.tone} />
                </div>
                <span className="font-code w-12 text-right text-xs font-semibold">
                  {s.share}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Métriques Clés">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {keyMetrics.map((m) => (
              <div
                key={m.label}
                className="surface-muted rounded-xl p-4 text-center"
              >
                <div className="font-editorial text-2xl font-bold">{m.val}</div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export const CrmTeamView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, notify } = useApp();
  const currency = crm.settings.currency;
  const freelances = crm.teamMembers.filter((m) => m.type === 'Freelance').length;

  return (
    <div className="animate-view space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-card border-t-[3px] border-t-[var(--accent-blue)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Total Équipe
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {10 + crm.teamMembers.length}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-green)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Freelances
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">{5 + freelances}</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-amber)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Masse Salariale
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">168K {currency}</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-purple)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Postes Ouverts
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">3</div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button size="sm" onClick={onOpenCreate}>
          + Nouveau Membre
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {crm.teamMembers.map((m) => (
          <div
            key={m.id}
            onClick={() => notify(`${m.name} — ${m.email}`)}
            className="surface-card cursor-pointer p-5 text-center transition hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
          >
            <div
              className="font-editorial mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-sm"
              style={{ backgroundColor: m.color }}
            >
              {m.initials}
            </div>
            <div className="mt-3 text-[14px] font-semibold text-[var(--text-primary)]">
              {m.name}
            </div>
            <div className="text-xs text-[var(--text-muted)]">{m.role}</div>
            <div className="mt-4 flex justify-center gap-6 text-xs text-[var(--text-muted)]">
              <div>
                <strong className="block text-sm font-bold text-[var(--text-primary)]">
                  {m.statValue}
                </strong>
                {m.statLabel}
              </div>
              <div>
                <strong className="block text-sm font-bold text-[var(--text-primary)]">
                  {m.department}
                </strong>
                Dept
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={onOpenCreate}
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] p-5 text-center transition hover:bg-[var(--bg-surface-muted)]"
        >
          <span className="text-2xl font-light text-[var(--text-muted)]">+</span>
          <span className="mt-2 text-sm font-semibold text-[var(--text-secondary)]">
            Poste Ouvert
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            Content Writer · CDI
          </span>
        </button>
      </div>
    </div>
  );
};

export const CrmSettingsView: React.FC = () => {
  const { crm, updateSettings, setCurrentPage } = useApp();
  const [form, setForm] = useState(crm.settings);

  const ToggleRow: React.FC<{
    label: string;
    checked: boolean;
    onToggle: () => void;
  }> = ({ label, checked, onToggle }) => (
    <div className="hairline-b flex items-center justify-between py-3 last:border-b-0">
      <span className="text-[13px] text-[var(--text-primary)]">{label}</span>
      <button
        type="button"
        onClick={onToggle}
        className={`relative h-6 w-11 cursor-pointer rounded-full transition ${
          checked ? 'bg-[var(--bg-invert)]' : 'bg-[var(--bg-surface-muted)]'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-[var(--bg-surface)] transition-all ${
            checked ? 'right-1' : 'left-1'
          }`}
        />
      </button>
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        updateSettings(form);
      }}
      className="animate-view space-y-5"
    >
      <div className="flex justify-end">
        <Button type="submit" size="sm">
          <Save className="h-3.5 w-3.5" />
          Sauvegarder les paramètres
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Informations Agence">
          <div className="space-y-3.5">
            <FormField label="Nom de l'agence">
              <input
                className={inputCls}
                value={form.agencyName}
                onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
              />
            </FormField>
            <FormField label="Email">
              <input
                className={inputCls}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormField>
            <FormField label="Téléphone">
              <input
                className={inputCls}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Adresse">
              <input
                className={inputCls}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="ICE / RC">
                <input
                  className={inputCls}
                  value={form.ice}
                  onChange={(e) => setForm({ ...form, ice: e.target.value })}
                />
              </FormField>
              <FormField label="Devise">
                <select
                  className={inputCls}
                  value={form.currency}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      currency: e.target.value as 'MAD' | 'EUR' | 'USD',
                    })
                  }
                >
                  <option value="MAD">MAD — Dirham Marocain</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="USD">USD — Dollar</option>
                </select>
              </FormField>
            </div>
          </div>
        </Card>

        <Card title="Facturation & TVA">
          <div className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Taux TVA (%)">
                <input
                  className={inputCls}
                  type="number"
                  value={form.tvaRate}
                  onChange={(e) =>
                    setForm({ ...form, tvaRate: Number(e.target.value) })
                  }
                />
              </FormField>
              <FormField label="Délai paiement (jours)">
                <input
                  className={inputCls}
                  type="number"
                  value={form.paymentDelayDays}
                  onChange={(e) =>
                    setForm({ ...form, paymentDelayDays: Number(e.target.value) })
                  }
                />
              </FormField>
              <FormField label="Préfixe facture">
                <input
                  className={inputCls}
                  value={form.invoicePrefix}
                  onChange={(e) =>
                    setForm({ ...form, invoicePrefix: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Préfixe devis">
                <input
                  className={inputCls}
                  value={form.quotePrefix}
                  onChange={(e) => setForm({ ...form, quotePrefix: e.target.value })}
                />
              </FormField>
            </div>
            <FormField label="RIB Bancaire">
              <input
                className={inputCls}
                value={form.rib}
                onChange={(e) => setForm({ ...form, rib: e.target.value })}
              />
            </FormField>
            <FormField label="Mentions légales facture">
              <textarea
                className={inputCls}
                rows={3}
                value={form.legalMentions}
                onChange={(e) =>
                  setForm({ ...form, legalMentions: e.target.value })
                }
              />
            </FormField>
          </div>
        </Card>

        <Card title="Notifications">
          <ToggleRow
            label="Email — Nouveau client"
            checked={form.notifications.newClient}
            onToggle={() =>
              setForm({
                ...form,
                notifications: {
                  ...form.notifications,
                  newClient: !form.notifications.newClient,
                },
              })
            }
          />
          <ToggleRow
            label="Email — Paiement reçu"
            checked={form.notifications.paymentReceived}
            onToggle={() =>
              setForm({
                ...form,
                notifications: {
                  ...form.notifications,
                  paymentReceived: !form.notifications.paymentReceived,
                },
              })
            }
          />
          <ToggleRow
            label="Alerte — Facture en retard"
            checked={form.notifications.overdueInvoice}
            onToggle={() =>
              setForm({
                ...form,
                notifications: {
                  ...form.notifications,
                  overdueInvoice: !form.notifications.overdueInvoice,
                },
              })
            }
          />
          <ToggleRow
            label="Rapport hebdomadaire par email"
            checked={form.notifications.weeklyReport}
            onToggle={() =>
              setForm({
                ...form,
                notifications: {
                  ...form.notifications,
                  weeklyReport: !form.notifications.weeklyReport,
                },
              })
            }
          />
        </Card>

        <Card title="Accès & Sécurité">
          <div className="space-y-4">
            <ToggleRow
              label="Authentification 2 facteurs (2FA)"
              checked={form.twoFactorEnabled}
              onToggle={() =>
                setForm({ ...form, twoFactorEnabled: !form.twoFactorEnabled })
              }
            />
            <div className="surface-muted flex items-center justify-between rounded-xl p-4">
              <div>
                <div className="text-xs font-semibold">
                  Gestion des comptes & mots de passe
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Gérée dans le module Administration Workflow V2.2
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage('wf-admin')}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Ouvrir Admin
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </form>
  );
};
