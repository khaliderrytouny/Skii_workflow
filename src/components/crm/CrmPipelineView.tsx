import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  GripVertical,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CrmDeal, PipelineStage } from '../../types';
import { formatCurrency } from '../../utils/workflow';
import {
  Button,
  Drawer,
  FormField,
  inputCls,
  ProgressBar,
  ServiceTag,
  StatusBadge,
} from '../ui/Primitives';

const STAGES: {
  id: PipelineStage;
  label: string;
  accent: string;
  dot: string;
}[] = [
  { id: 'prospect', label: 'Prospect', accent: 'border-l-[var(--accent-blue)]', dot: 'bg-[var(--accent-blue)]' },
  { id: 'qualifie', label: 'Qualifié', accent: 'border-l-[var(--accent-green)]', dot: 'bg-[var(--accent-green)]' },
  { id: 'proposition', label: 'Proposition', accent: 'border-l-[var(--accent-amber)]', dot: 'bg-[var(--accent-amber)]' },
  { id: 'negociation', label: 'Négociation', accent: 'border-l-[var(--accent-purple)]', dot: 'bg-[var(--accent-purple)]' },
  { id: 'gagne', label: 'Gagné / Perdu', accent: 'border-l-[var(--accent-green)]', dot: 'bg-[var(--accent-green)]' },
];

export const CrmPipelineView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, moveDealStage, updateDeal, deleteDeal } = useApp();
  const [search, setSearch] = useState('');
  const [dragDealId, setDragDealId] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<CrmDeal | null>(null);

  const currency = crm.settings.currency;

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return crm.deals;
    return crm.deals.filter(
      (d) =>
        d.company.toLowerCase().includes(q) ||
        d.service.toLowerCase().includes(q) ||
        d.owner.toLowerCase().includes(q)
    );
  }, [crm.deals, search]);

  const totalPipeline = crm.deals
    .filter((d) => d.stage !== 'perdu')
    .reduce((acc, d) => acc + d.value, 0);
  const negotiationTotal = crm.deals
    .filter((d) => d.stage === 'negociation')
    .reduce((acc, d) => acc + d.value, 0);
  const wonCount = crm.deals.filter((d) => d.stage === 'gagne').length;
  const conversionRate = crm.deals.length
    ? Math.max(34, Math.round((wonCount / crm.deals.length) * 100))
    : 34;

  const handleDrop = (stage: PipelineStage) => {
    if (dragDealId) {
      moveDealStage(dragDealId, stage);
      setDragDealId(null);
    }
  };

  return (
    <div className="animate-view space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par entreprise, service, commercial…"
            className={`${inputCls} pl-9`}
          />
        </div>
        <Button size="sm" onClick={onOpenCreate}>
          + Opportunité
        </Button>
      </div>

      {/* Stat Boxes */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="surface-card border-t-[3px] border-t-[var(--accent-green)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Total Pipeline
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(totalPipeline, currency)}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-blue)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            En Négociation
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">
            {formatCurrency(negotiationTotal, currency)}
          </div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-amber)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Taux de Conversion
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">{conversionRate}%</div>
        </div>
        <div className="surface-card border-t-[3px] border-t-[var(--accent-purple)] p-4">
          <div className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Durée Moy. Cycle
          </div>
          <div className="font-editorial mt-1 text-2xl font-bold">18 jours</div>
        </div>
      </div>

      {/* 5-Column Kanban */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
        {STAGES.map((stage) => {
          const colDeals = filteredDeals.filter((d) =>
            stage.id === 'gagne'
              ? d.stage === 'gagne' || d.stage === 'perdu'
              : d.stage === stage.id
          );
          const colSum = colDeals.reduce((a, d) => a + d.value, 0);

          return (
            <div
              key={stage.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage.id)}
              className="surface-muted flex min-h-[420px] flex-col rounded-2xl p-3"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                  <span className="text-[11px] font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                    {stage.label}
                  </span>
                </div>
                <span className="font-code rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                  {colDeals.length}
                </span>
              </div>

              <div className="mb-3 px-1 text-[11px] font-medium text-[var(--text-muted)]">
                {formatCurrency(colSum, currency)}
              </div>

              <div className="flex-1 space-y-2.5">
                {colDeals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={() => setDragDealId(deal.id)}
                    onClick={() => setSelectedDeal(deal)}
                    className={`surface-card group cursor-pointer border-l-[3px] p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--border-strong)] ${
                      deal.stage === 'perdu'
                        ? 'border-l-[var(--accent-red)] opacity-75'
                        : stage.accent
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        {deal.company}
                      </h4>
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100" />
                    </div>

                    <div className="font-editorial mt-1 text-[15px] font-bold text-[var(--text-primary)]">
                      {formatCurrency(deal.value, currency)}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <ServiceTag label={deal.service} />
                      {deal.stage === 'gagne' ? (
                        <StatusBadge tone="green" label="Gagné" />
                      ) : deal.stage === 'perdu' ? (
                        <StatusBadge tone="red" label="Perdu" />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <Clock className="h-3 w-3" />
                          J+{deal.daysInStage}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="h-3 w-3" />
                        {deal.owner.split(' ')[0]}
                      </span>
                      <span className="font-code">{deal.probability}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Deal Detail Drawer */}
      <Drawer
        open={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        title={selectedDeal?.company ?? ''}
        subtitle={
          selectedDeal
            ? `${formatCurrency(selectedDeal.value, currency)} · ${selectedDeal.service}`
            : ''
        }
      >
        {selectedDeal && (
          <div className="space-y-5">
            <div className="surface-muted rounded-xl p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Probabilité de signature</span>
                <span className="font-code font-bold">{selectedDeal.probability}%</span>
              </div>
              <ProgressBar value={selectedDeal.probability} tone="green" />
            </div>

            <div className="space-y-2">
              <div className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Changer d’étape
              </div>
              <div className="flex flex-wrap gap-2">
                {(['prospect', 'qualifie', 'proposition', 'negociation', 'gagne', 'perdu'] as PipelineStage[]).map(
                  (st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={selectedDeal.stage === st ? 'primary' : 'outline'}
                      onClick={() => {
                        moveDealStage(selectedDeal.id, st);
                        setSelectedDeal((prev) =>
                          prev ? { ...prev, stage: st } : null
                        );
                      }}
                    >
                      {st === 'prospect'
                        ? 'Prospect'
                        : st === 'qualifie'
                        ? 'Qualifié'
                        : st === 'proposition'
                        ? 'Proposition'
                        : st === 'negociation'
                        ? 'Négociation'
                        : st === 'gagne'
                        ? 'Gagné ✓'
                        : 'Perdu'}
                    </Button>
                  )
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateDeal(selectedDeal);
                setSelectedDeal(null);
              }}
              className="space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Montant estimé">
                  <input
                    className={inputCls}
                    type="number"
                    value={selectedDeal.value}
                    onChange={(e) =>
                      setSelectedDeal({
                        ...selectedDeal,
                        value: Number(e.target.value),
                      })
                    }
                  />
                </FormField>
                <FormField label="Contact principal">
                  <input
                    className={inputCls}
                    value={selectedDeal.contact}
                    onChange={(e) =>
                      setSelectedDeal({ ...selectedDeal, contact: e.target.value })
                    }
                  />
                </FormField>
              </div>
              <FormField label="Notes commerciales">
                <textarea
                  className={inputCls}
                  rows={4}
                  value={selectedDeal.notes}
                  onChange={(e) =>
                    setSelectedDeal({ ...selectedDeal, notes: e.target.value })
                  }
                />
              </FormField>

              <div className="hairline-t flex items-center justify-between pt-4">
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    deleteDeal(selectedDeal.id);
                    setSelectedDeal(null);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Supprimer
                </Button>
                <div className="flex gap-2">
                  {selectedDeal.stage !== 'prospect' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const order: PipelineStage[] = [
                          'prospect',
                          'qualifie',
                          'proposition',
                          'negociation',
                          'gagne',
                        ];
                        const idx = order.indexOf(selectedDeal.stage);
                        if (idx > 0) {
                          moveDealStage(selectedDeal.id, order[idx - 1]);
                          setSelectedDeal({
                            ...selectedDeal,
                            stage: order[idx - 1],
                          });
                        }
                      }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Reculer
                    </Button>
                  )}
                  {selectedDeal.stage !== 'gagne' && selectedDeal.stage !== 'perdu' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const order: PipelineStage[] = [
                          'prospect',
                          'qualifie',
                          'proposition',
                          'negociation',
                          'gagne',
                        ];
                        const idx = order.indexOf(selectedDeal.stage);
                        if (idx >= 0 && idx < order.length - 1) {
                          moveDealStage(selectedDeal.id, order[idx + 1]);
                          setSelectedDeal({
                            ...selectedDeal,
                            stage: order[idx + 1],
                          });
                        }
                      }}
                    >
                      Avancer
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button type="submit" size="sm">
                    Sauvegarder
                  </Button>
                </div>
              </div>
            </form>
          </div>
        )}
      </Drawer>
    </div>
  );
};
