import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Mail,
  Printer,
  RefreshCw,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { REVENUE_HISTORY } from '../../data/seed';
import type { CrmInvoice, CrmQuote } from '../../types';
import {
  formatCurrency,
  formatFileSize,
} from '../../utils/workflow';
import { InteractiveBarChart } from '../charts/Charts';
import {
  Button,
  Card,
  KpiCard,
  Modal,
  ProgressBar,
  ServiceTag,
  StatusBadge,
} from '../ui/Primitives';

export const CrmInvoicesView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, updateInvoiceStatus, notify } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'late'>('all');
  const [previewInvoice, setPreviewInvoice] = useState<CrmInvoice | null>(null);

  const currency = crm.settings.currency;

  const ttc = (inv: CrmInvoice) =>
    Math.round(inv.amountHT * (1 + inv.tvaRate / 100));

  const totals = {
    paid: crm.invoices
      .filter((i) => i.status === 'paid')
      .reduce((a, i) => a + ttc(i), 0),
    pending: crm.invoices
      .filter((i) => i.status === 'pending')
      .reduce((a, i) => a + ttc(i), 0),
    late: crm.invoices
      .filter((i) => i.status === 'late')
      .reduce((a, i) => a + ttc(i), 0),
    all: crm.invoices.reduce((a, i) => a + ttc(i), 0),
  };

  const filtered = crm.invoices.filter(
    (i) => statusFilter === 'all' || i.status === statusFilter
  );

  return (
    <div className="animate-view space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-card border-t-[3px] border-t-[var(--accent-green)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Encaissé (factures)
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(totals.paid, currency)}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-amber)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En attente
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(totals.pending, currency)}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-red)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En retard
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold text-[var(--accent-red)]">
            {formatCurrency(totals.late, currency)}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-blue)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Total émis
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(totals.all, currency)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'Toutes'],
              ['paid', 'Payées'],
              ['pending', 'En attente'],
              ['late', 'En retard'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setStatusFilter(k)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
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
          + Nouvelle Facture
        </Button>
      </div>

      <Card noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="hairline-b text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              <tr>
                <th className="px-5 py-3.5">N° Facture</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Services</th>
                <th className="px-4 py-3.5">Montant HT</th>
                <th className="px-4 py-3.5">TVA</th>
                <th className="px-4 py-3.5">Total TTC</th>
                <th className="px-4 py-3.5">Échéance</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((inv) => {
                const tvaAmt = Math.round(inv.amountHT * (inv.tvaRate / 100));
                const totalTTC = inv.amountHT + tvaAmt;
                return (
                  <tr key={inv.id} className="hover:bg-[var(--bg-surface-hover)]">
                    <td className="font-code px-5 py-3.5 text-xs font-semibold">
                      {inv.number}
                    </td>
                    <td className="px-4 py-3.5 font-medium">{inv.clientName}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {inv.services.map((s) => (
                          <ServiceTag key={s} label={s} />
                        ))}
                      </div>
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs">
                      {formatCurrency(inv.amountHT, currency)}
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs text-[var(--text-muted)]">
                      {formatCurrency(tvaAmt, currency)}
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs font-bold">
                      {formatCurrency(totalTTC, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-muted)]">
                      {inv.dueDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        tone={
                          inv.status === 'paid'
                            ? 'green'
                            : inv.status === 'pending'
                            ? 'amber'
                            : 'red'
                        }
                        label={
                          inv.status === 'paid'
                            ? 'Payée'
                            : inv.status === 'pending'
                            ? 'En attente'
                            : 'En retard'
                        }
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        {inv.status !== 'paid' && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateInvoiceStatus(inv.id, 'paid')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Encaisser
                            </Button>
                            <Button
                              variant={inv.status === 'late' ? 'danger' : 'outline'}
                              size="sm"
                              onClick={() =>
                                notify(
                                  `Relance envoyée à ${inv.clientName} (${inv.number})`,
                                  'success'
                                )
                              }
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Relancer
                            </Button>
                          </>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewInvoice(inv)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Printable Invoice Modal */}
      <Modal
        open={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        title={`Aperçu Facture ${previewInvoice?.number ?? ''}`}
        wide
      >
        {previewInvoice && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="font-editorial text-2xl font-bold">
                    {crm.settings.agencyName}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">
                    {crm.settings.address} · {crm.settings.phone}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    ICE : {crm.settings.ice}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-code text-lg font-bold">
                    {previewInvoice.number}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">
                    Émise le {previewInvoice.issueDate}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Échéance : {previewInvoice.dueDate}
                  </div>
                </div>
              </div>

              <div className="hairline-t hairline-b my-5 py-4">
                <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Facturé à
                </div>
                <div className="mt-1 text-sm font-bold">
                  {previewInvoice.clientName}
                </div>
                {(() => {
                  const matchedClient = crm.clients.find(
                    (c) => c.name === previewInvoice.clientName
                  );
                  return matchedClient?.ice ? (
                    <div className="font-code mt-0.5 text-xs text-[var(--text-muted)]">
                      ICE : {matchedClient.ice}
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">
                    Prestations ({previewInvoice.services.join(', ')})
                  </span>
                  <span className="font-code font-semibold">
                    {formatCurrency(previewInvoice.amountHT, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">
                    TVA ({previewInvoice.tvaRate}%)
                  </span>
                  <span className="font-code">
                    {formatCurrency(
                      previewInvoice.amountHT * (previewInvoice.tvaRate / 100),
                      currency
                    )}
                  </span>
                </div>
                <div className="hairline-t flex justify-between pt-3 text-sm font-bold">
                  <span>Total TTC</span>
                  <span className="font-code">
                    {formatCurrency(ttc(previewInvoice), currency)}
                  </span>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-[var(--bg-surface)] p-3 text-[11px] text-[var(--text-muted)]">
                <div>RIB : {crm.settings.rib}</div>
                <div className="mt-1">{crm.settings.legalMentions}</div>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPreviewInvoice(null)}>
                Fermer
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Imprimer / Enregistrer PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const CrmQuotesView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const {
    crm,
    updateQuoteStatus,
    updateQuotePdf,
    uploadQuotePdfFile,
    loadQuotePdfBlobUrl,
    convertQuoteToInvoice,
    notify,
  } = useApp();
  const [previewQuote, setPreviewQuote] = useState<CrmQuote | null>(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string>('');
  const currency = crm.settings.currency;

  useEffect(() => {
    let active = true;
    let createdBlobUrl = '';

    if (!previewQuote?.debutPdf) {
      setPreviewPdfUrl('');
      return () => {};
    }

    void loadQuotePdfBlobUrl(previewQuote)
      .then((url) => {
        if (!active) {
          if (url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        if (url.startsWith('blob:')) createdBlobUrl = url;
        setPreviewPdfUrl(url);
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Erreur chargement PDF', 'error');
      });

    return () => {
      active = false;
      if (createdBlobUrl) URL.revokeObjectURL(createdBlobUrl);
    };
  }, [previewQuote]);

  const acceptedCount = crm.quotes.filter((q) => q.status === 'accepted').length;
  const acceptanceRate = crm.quotes.length
    ? Math.max(78, Math.round((acceptedCount / crm.quotes.length) * 100))
    : 78;

  const handleQuotePdfUpload = async (
    quoteId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await uploadQuotePdfFile(quoteId, file);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur import PDF', 'error');
    }
  };

  return (
    <div className="animate-view space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="surface-muted inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium">
          <span>Taux d&apos;acceptation :</span>
          <strong className="text-[var(--accent-green)]">{acceptanceRate}%</strong>
        </div>
        <Button size="sm" onClick={onOpenCreate}>
          + Nouveau Devis
        </Button>
      </div>

      <Card noPadding>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="hairline-b text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
              <tr>
                <th className="px-5 py-3.5">Référence</th>
                <th className="px-4 py-3.5">Prospect / Client</th>
                <th className="px-4 py-3.5">Services Proposés</th>
                <th className="px-4 py-3.5">Montant</th>
                <th className="px-4 py-3.5">Créé le</th>
                <th className="px-4 py-3.5">Début (PDF)</th>
                <th className="px-4 py-3.5">Validité</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {crm.quotes.map((q) => (
                <tr key={q.id} className="hover:bg-[var(--bg-surface-hover)]">
                  <td className="font-code px-5 py-3.5 text-xs font-semibold">
                    {q.number}
                  </td>
                  <td className="px-4 py-3.5 font-medium">{q.clientName}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {q.services.map((s) => (
                        <ServiceTag key={s} label={s} />
                      ))}
                    </div>
                  </td>
                  <td className="font-code px-4 py-3.5 text-xs font-bold">
                    {formatCurrency(q.amount, currency)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-muted)]">
                    {q.createdAt}
                  </td>
                  <td className="px-4 py-3.5">
                    {q.debutPdf ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewQuote(q)}
                          title={`Aperçu : ${q.debutPdf.name}`}
                          className="inline-flex max-w-[140px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-blue-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-blue)] transition hover:opacity-85"
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{q.debutPdf.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewQuote(q)}
                          title="Voir le PDF"
                          className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <label
                          title="Remplacer le PDF"
                          className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => handleQuotePdfUpload(q.id, e)}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => updateQuotePdf(q.id, undefined)}
                          title="Retirer le PDF"
                          className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--accent-red-soft)] hover:text-[var(--accent-red)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Déposer PDF</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          onChange={(e) => handleQuotePdfUpload(q.id, e)}
                        />
                      </label>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-muted)]">
                    {q.validUntil}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge
                      tone={
                        q.status === 'accepted'
                          ? 'green'
                          : q.status === 'pending'
                          ? 'amber'
                          : 'neutral'
                      }
                      label={
                        q.status === 'accepted'
                          ? 'Accepté'
                          : q.status === 'pending'
                          ? 'En attente'
                          : 'Expiré'
                      }
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      {q.status === 'pending' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuoteStatus(q.id, 'accepted')}
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            Accepter
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => convertQuoteToInvoice(q.id)}
                          >
                            Facturer →
                          </Button>
                        </>
                      )}
                      {q.status === 'accepted' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => convertQuoteToInvoice(q.id)}
                        >
                          Émettre Facture
                        </Button>
                      )}
                      {q.status === 'expired' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            updateQuoteStatus(q.id, 'pending');
                            notify(`Devis ${q.number} renouvelé pour 30 jours.`, 'success');
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Renouveler
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Quote Début PDF Preview Modal */}
      <Modal
        open={Boolean(previewQuote?.debutPdf)}
        onClose={() => setPreviewQuote(null)}
        title={`Début PDF — ${previewQuote?.number ?? ''}`}
        subtitle={
          previewQuote?.debutPdf
            ? `${previewQuote.debutPdf.name} · ${formatFileSize(
                previewQuote.debutPdf.size
              )} · Importé le ${previewQuote.debutPdf.uploadedAt}`
            : ''
        }
        wide
      >
        {previewQuote?.debutPdf && (
          <div className="space-y-4">
            {previewPdfUrl ? (
              <iframe
                title={previewQuote.debutPdf.name}
                src={previewPdfUrl}
                className="h-[62vh] w-full rounded-xl border border-[var(--border-subtle)] bg-white"
              />
            ) : (
              <div className="flex h-[62vh] items-center justify-center rounded-xl border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                Chargement du document PDF…
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]">
                <Upload className="h-3.5 w-3.5" />
                Remplacer le PDF
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={async (e) => {
                    await handleQuotePdfUpload(previewQuote.id, e);
                    setPreviewQuote(null);
                  }}
                />
              </label>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setPreviewQuote(null)}>
                  Fermer
                </Button>
                {previewPdfUrl && (
                  <a
                    href={previewPdfUrl}
                    download={previewQuote.debutPdf.name}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-invert)] px-4 py-2 text-[13px] font-medium text-[var(--text-invert)] transition hover:opacity-90"
                  >
                    <Download className="h-4 w-4" />
                    Télécharger PDF
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const CrmFinanceView: React.FC = () => {
  const { crm, notify } = useApp();
  const currency = crm.settings.currency;
  const finance2026 = REVENUE_HISTORY.slice(-5);

  const expenses = [
    { label: 'Salaires & Freelances', amount: 168000, pct: 54, tone: 'dark' as const },
    { label: 'Outils & Logiciels', amount: 43680, pct: 14, tone: 'blue' as const },
    { label: 'Bureaux & Loyer', amount: 31200, pct: 10, tone: 'amber' as const },
    { label: 'Marketing Agence', amount: 24960, pct: 8, tone: 'purple' as const },
    { label: 'Divers & Frais', amount: 43680, pct: 14, tone: 'green' as const },
  ];

  const exportCsv = () => {
    const rows = [
      ['Mois', `CA (${currency})`, `Objectif (${currency})`],
      ...finance2026.map((r) => [r.label, String(r.val), String(r.target ?? '')]),
    ];
    const csv = rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skaii-bilan-2026.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('Bilan financier CSV exporté.', 'success');
  };

  return (
    <div className="animate-view space-y-5">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download className="h-3.5 w-3.5" />
          Exporter Bilan CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          accent="green"
          label="CA Cumulé 2026"
          value="4,87M"
          icon={<TrendingUp className="h-4 w-4" />}
          sub={<span className="font-semibold text-[var(--accent-green)]">▲ 24% vs 2025</span>}
        />
        <KpiCard
          accent="blue"
          label="Trésorerie"
          value="672K"
          sub={`${currency} disponibles`}
        />
        <KpiCard
          accent="amber"
          label="Charges Mensuelles"
          value="312K"
          sub="Salaires + Opex"
        />
        <KpiCard
          accent="purple"
          label="Marge Nette"
          value="67%"
          sub={<span className="font-semibold text-[var(--accent-green)]">▲ 5pts vs année passée</span>}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Évolution CA mensuel 2026">
          <InteractiveBarChart data={finance2026} currency={currency} height={210} />
        </Card>

        <Card title="Répartition Charges">
          <div className="space-y-4">
            {expenses.map((ex) => (
              <div key={ex.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{ex.label}</span>
                  <span className="font-code font-semibold">
                    {formatCurrency(ex.amount, currency)} · {ex.pct}%
                  </span>
                </div>
                <ProgressBar value={ex.pct} tone={ex.tone} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
