import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Compass,
  FileText,
  FolderKanban,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppPage } from '../../types';
import { isManager } from '../../utils/workflow';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    commandOpen,
    setCommandOpen,
    currentUser,
    crm,
    wf,
    theme,
    toggleTheme,
    setCurrentPage,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const mgr = isManager(currentUser);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];
    const go = (page: AppPage) => {
      setCurrentPage(page);
      setCommandOpen(false);
    };

    if (mgr) {
      const crmPages: [AppPage, string][] = [
        ['crm-dashboard', 'Tableau de Bord CRM'],
        ['crm-pipeline', 'Pipeline CRM'],
        ['crm-clients', 'Clients'],
        ['crm-projets', 'Projets CRM'],
        ['crm-taches', 'Tâches Kanban'],
        ['crm-facturation', 'Facturation'],
        ['crm-devis', 'Devis & Contrats'],
        ['crm-finance', 'Finance & Trésorerie'],
        ['crm-marketing', 'Campagnes Marketing'],
        ['crm-rapports', 'Rapports & KPI'],
        ['crm-equipe', 'Équipe & RH'],
        ['crm-parametres', 'Paramètres'],
      ];
      crmPages.forEach(([id, label]) =>
        list.push({
          id: `nav-${id}`,
          group: 'Navigation CRM',
          label,
          hint: 'Studio CRM',
          icon: <Compass className="h-4 w-4" />,
          action: () => go(id),
        })
      );

      crm.clients.forEach((c) =>
        list.push({
          id: `cli-${c.id}`,
          group: 'Clients',
          label: c.name,
          hint: `${c.sector}${c.ice ? ` · ICE ${c.ice}` : ''} · ${c.monthlyRevenue.toLocaleString('fr-FR')} MAD`,
          icon: <Briefcase className="h-4 w-4" />,
          action: () => go('crm-clients'),
        })
      );

      crm.invoices.forEach((inv) =>
        list.push({
          id: `inv-${inv.id}`,
          group: 'Factures',
          label: `${inv.number} — ${inv.clientName}`,
          hint: `${inv.amountHT.toLocaleString('fr-FR')} MAD HT`,
          icon: <FileText className="h-4 w-4" />,
          action: () => go('crm-facturation'),
        })
      );
    }

    const wfPages: [AppPage, string][] = [
      ['wf-dashboard', 'Workflow — Espace semaine'],
      ['wf-messages', 'Workflow — Communications'],
      ['wf-goals', 'Workflow — Objectifs'],
      ['wf-tasks', 'Workflow — Actions clés'],
      ['wf-projects', 'Workflow — Projets'],
      ['wf-groups', 'Workflow — Groupes'],
      ['wf-drive', 'Workflow — Drive interne'],
      ['wf-account', 'Mon compte & sauvegardes'],
    ];
    if (mgr) {
      wfPages.push(
        ['wf-review', 'Workflow — Validations'],
        ['wf-recurring', 'Workflow — Récurrences'],
        ['wf-admin', 'Workflow — Administration']
      );
    }

    wfPages.forEach(([id, label]) =>
      list.push({
        id: `wf-${id}`,
        group: 'Workflow V2.2',
        label,
        hint: 'Hebdomadaire',
        icon: <FolderKanban className="h-4 w-4" />,
        action: () => go(id),
      })
    );

    wf?.spaces
      .filter((s) => s.on === 1)
      .forEach((sp) =>
        list.push({
          id: `sp-${sp.id}`,
          group: 'Espaces Workflow',
          label: sp.name,
          hint: sp.kind === 'project' ? 'Projet' : 'Groupe',
          icon: <FolderKanban className="h-4 w-4" />,
          action: () => {
            setCurrentPage('wf-tasks', { space: String(sp.id) });
            setCommandOpen(false);
          },
        })
      );

    list.push({
      id: 'act-theme',
      group: 'Préférences',
      label: theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre',
      hint: 'Thème',
      icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
      action: () => {
        toggleTheme();
        setCommandOpen(false);
      },
    });

    return list;
  }, [mgr, crm.clients, crm.invoices, wf, theme, setCurrentPage, setCommandOpen, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.hint?.toLowerCase().includes(q) ?? false) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandOpen(false);
      else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, filtered, selectedIndex, setCommandOpen]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setCommandOpen(false);
      }}
    >
      <div
        className="surface-card animate-view w-full max-w-xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-elevated)' }}
      >
        <div className="hairline-b flex items-center gap-3 px-4 py-3.5">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Aller vers une vue, client, facture, projet…"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          <kbd className="font-code rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              Aucun résultat pour « {query} »
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === selectedIndex
                    ? 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-xs">
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                    {item.label}
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {item.group}
                    {item.hint ? ` · ${item.hint}` : ''}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
