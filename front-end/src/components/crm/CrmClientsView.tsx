import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CrmClient, CrmClientStatus } from '../../types';
import { formatCurrency } from '../../utils/workflow';
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  FormField,
  inputCls,
  ServiceTag,
  StatusBadge,
} from '../ui/Primitives';

const PAGE_SIZE = 6;
const SERVICE_CHOICES = [
  'SEO',
  'Google Ads',
  'Meta Ads',
  'Social',
  'Web',
  'Branding',
  'Vidéo',
  'Email',
  'Content',
];

export const CrmClientsView: React.FC<{ onOpenCreate: () => void }> = ({
  onOpenCreate,
}) => {
  const { crm, updateClient, deleteClient } = useApp();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'revenue' | 'name' | 'date'>('revenue');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CrmClient | null>(null);

  const currency = crm.settings.currency;
  const sectors = useMemo(
    () => [...new Set(crm.clients.map((c) => c.sector))],
    [crm.clients]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = crm.clients.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (sectorFilter !== 'all' && c.sector !== sectorFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.ice.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q) &&
        !c.sector.toLowerCase().includes(q) &&
        !c.owner.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'revenue') return b.monthlyRevenue - a.monthlyRevenue;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [crm.clients, statusFilter, sectorFilter, sortBy, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const statusCounts = {
    all: crm.clients.length,
    active: crm.clients.filter((c) => c.status === 'active').length,
    pending: crm.clients.filter((c) => c.status === 'pending').length,
    paused: crm.clients.filter((c) => c.status === 'paused').length,
    prospect: crm.clients.filter((c) => c.status === 'prospect').length,
  };

  const statusBadge = (st: CrmClientStatus) => {
    if (st === 'active') return <StatusBadge tone="green" label="Actif" />;
    if (st === 'pending') return <StatusBadge tone="amber" label="En cours" />;
    if (st === 'paused') return <StatusBadge tone="neutral" label="En pause" />;
    return <StatusBadge tone="blue" label="Prospect" />;
  };

  return (
    <div className="animate-view space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['all', `Tous (${statusCounts.all})`],
              ['active', `Actifs (${statusCounts.active})`],
              ['pending', `En cours (${statusCounts.pending})`],
              ['paused', `En pause (${statusCounts.paused})`],
              ['prospect', `Prospects (${statusCounts.prospect})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                statusFilter === key
                  ? 'border-[var(--bg-invert)] bg-[var(--bg-invert)] text-[var(--text-invert)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Button size="sm" onClick={onOpenCreate}>
          + Nouveau Client
        </Button>
      </div>

      {/* Search + Sector + Sort */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher un client, ICE, email, responsable…"
            className={`${inputCls} pl-9`}
          />
        </div>

        <select
          value={sectorFilter}
          onChange={(e) => {
            setSectorFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] outline-none"
        >
          <option value="all">Tous les secteurs</option>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] outline-none"
        >
          <option value="revenue">Trier : Revenus ↓</option>
          <option value="name">Trier : Nom A-Z</option>
          <option value="date">Trier : Date d’ajout</option>
        </select>
      </div>

      {/* Table */}
      <Card noPadding>
        {paginated.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Aucun client trouvé"
              description="Ajustez vos filtres ou ajoutez un nouveau compte client."
              action={
                <Button size="sm" onClick={onOpenCreate}>
                  + Nouveau Client
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="hairline-b text-[10px] font-semibold tracking-[0.14em] text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Secteur</th>
                  <th className="px-4 py-3.5">Services</th>
                  <th className="px-4 py-3.5">Responsable</th>
                  <th className="px-4 py-3.5">CA Mensuel</th>
                  <th className="px-4 py-3.5">Statut</th>
                  <th className="px-4 py-3.5">Fidélité</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {paginated.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setEditing(c)}
                    className="cursor-pointer transition hover:bg-[var(--bg-surface-hover)]"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {c.name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{c.email}</div>
                      {c.ice && (
                        <div className="font-code mt-0.5 text-[11px] text-[var(--text-muted)]">
                          ICE: {c.ice}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {c.sector}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {c.services.map((s) => (
                          <ServiceTag key={s} label={s} />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                          style={{ backgroundColor: c.ownerColor }}
                        >
                          {c.ownerInitials}
                        </span>
                        <span className="text-xs font-medium">
                          {c.owner.split(' ')[0]}
                        </span>
                      </div>
                    </td>
                    <td className="font-code px-4 py-3.5 text-xs font-semibold">
                      {formatCurrency(c.monthlyRevenue, currency)}
                    </td>
                    <td className="px-4 py-3.5">{statusBadge(c.status)}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < c.loyalty ? 'fill-current' : 'opacity-25'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditing(c);
                        }}
                      >
                        Fiche / Éditer
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="hairline-t flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs text-[var(--text-muted)]">
          <span>
            Affichage {paginated.length} sur {filtered.length} client(s) filtrés (
            {crm.clients.length} fiches détaillées)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Préc.
            </Button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPage(idx + 1)}
                className={`h-7 min-w-[28px] cursor-pointer rounded-lg px-2 text-xs font-semibold transition ${
                  safePage === idx + 1
                    ? 'bg-[var(--bg-invert)] text-[var(--text-invert)]'
                    : 'hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Suiv.
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Client Detail Drawer */}
      <Drawer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.name ?? ''}
        subtitle={
          editing
            ? `${editing.sector} · ${editing.city}${
                editing.ice ? ` · ICE ${editing.ice}` : ''
              }`
            : ''
        }
      >
        {editing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await updateClient(editing)) {
                setEditing(null);
              }
            }}
            className="space-y-4"
          >
            <div className="surface-muted grid grid-cols-3 gap-3 rounded-xl p-3.5 text-xs">
              <div className="flex items-center gap-2 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate">{editing.email}</span>
              </div>
              <div className="flex items-center gap-2 truncate">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate">{editing.phone || '—'}</span>
              </div>
              <div className="flex items-center gap-2 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="truncate">{editing.city || 'Maroc'}</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Nom / Société">
                <input
                  className={inputCls}
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="ICE (Obligatoire) *">
                <input
                  className={`${inputCls} font-code`}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  placeholder="Ex: 002849102000048"
                  value={editing.ice}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => setEditing({ ...editing, ice: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Secteur">
                <input
                  className={inputCls}
                  value={editing.sector}
                  onChange={(e) => setEditing({ ...editing, sector: e.target.value })}
                />
              </FormField>
              <FormField label="Email">
                <input
                  className={inputCls}
                  type="email"
                  value={editing.email}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </FormField>
              <FormField label="Téléphone">
                <input
                  className={inputCls}
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </FormField>
              <FormField label={`CA Mensuel (${currency})`}>
                <input
                  className={inputCls}
                  type="number"
                  value={editing.monthlyRevenue}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      monthlyRevenue: Number(e.target.value),
                    })
                  }
                />
              </FormField>
              <FormField label="Statut">
                <select
                  className={inputCls}
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value as CrmClientStatus,
                    })
                  }
                >
                  <option value="active">Actif</option>
                  <option value="pending">En cours</option>
                  <option value="paused">En pause</option>
                  <option value="prospect">Prospect</option>
                </select>
              </FormField>
            </div>

            <FormField label="Services actifs">
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_CHOICES.map((srv) => {
                  const active = editing.services.includes(srv);
                  return (
                    <button
                      key={srv}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          services: active
                            ? editing.services.filter((s) => s !== srv)
                            : [...editing.services, srv],
                        })
                      }
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'border-[var(--bg-invert)] bg-[var(--bg-invert)] text-[var(--text-invert)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {srv}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="Notes internes">
              <textarea
                className={inputCls}
                rows={4}
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              />
            </FormField>

            <div className="hairline-t flex items-center justify-between pt-4">
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  deleteClient(editing.id);
                  setEditing(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Supprimer
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(null)}
                >
                  Fermer
                </Button>
                <Button type="submit" size="sm">
                  Enregistrer
                </Button>
              </div>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
};
