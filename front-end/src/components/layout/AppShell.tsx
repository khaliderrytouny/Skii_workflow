import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Briefcase,
  CheckCheck,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  CreditCard,
  FileCheck2,
  FileText,
  FolderKanban,
  HardDrive,
  Kanban,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  MessageSquareLock,
  Moon,
  Plus,
  Repeat,
  Search,
  Settings,
  Shield,
  Sun,
  Target,
  TrendingUp,
  UploadCloud,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppPage } from '../../types';
import {
  addDaysISO,
  formatDateFR,
  getInitials,
  getPendingValidations,
  isManager,
  ROLE_LABELS,
} from '../../utils/workflow';
import { Button } from '../ui/Primitives';

interface NavItemDef {
  id: AppPage;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

const PAGE_TITLES: Record<AppPage, { title: string; subtitle: string; primaryAction?: string }> = {
  'crm-dashboard': {
    title: 'Tableau de Bord',
    subtitle: 'Vue Générale & Performance',
    primaryAction: '+ Nouveau Client',
  },
  'crm-pipeline': {
    title: 'Pipeline CRM',
    subtitle: 'Cycle de vente & opportunités',
    primaryAction: '+ Opportunité',
  },
  'crm-clients': {
    title: 'Clients',
    subtitle: 'Portefeuille & comptes actifs',
    primaryAction: '+ Nouveau Client',
  },
  'crm-projets': {
    title: 'Projets',
    subtitle: 'Livraisons & budgets clients',
    primaryAction: '+ Nouveau Projet',
  },
  'crm-taches': {
    title: 'Tâches',
    subtitle: 'Kanban Sprint Agence',
    primaryAction: '+ Nouvelle Tâche',
  },
  'crm-facturation': {
    title: 'Facturation',
    subtitle: 'Émissions, TVA & relances',
    primaryAction: '+ Nouvelle Facture',
  },
  'crm-devis': {
    title: 'Devis & Contrats',
    subtitle: 'Propositions commerciales',
    primaryAction: '+ Nouveau Devis',
  },
  'crm-finance': {
    title: 'Finance & Trésorerie',
    subtitle: 'Exercice 2026 · En MAD',
    primaryAction: 'Exporter Bilan',
  },
  'crm-marketing': {
    title: 'Campagnes',
    subtitle: 'Performance Media & ROAS',
    primaryAction: '+ Campagne',
  },
  'crm-rapports': {
    title: 'Rapports & KPI',
    subtitle: 'Analyse multi-pôles',
    primaryAction: 'Imprimer PDF',
  },
  'crm-equipe': {
    title: 'Équipe & RH',
    subtitle: 'Collaborateurs & freelances',
    primaryAction: '+ Membre',
  },
  'crm-parametres': {
    title: 'Paramètres',
    subtitle: 'Configuration Skaii Studio',
  },
  'wf-dashboard': { title: 'Tableau de Bord Workflow', subtitle: '' },
  'wf-messages': {
    title: 'Communications',
    subtitle: '',
    primaryAction: '+ Communication',
  },
  'wf-team': { title: 'Équipe & effectifs', subtitle: '' },
  'wf-goals': { title: 'Objectifs de la semaine', subtitle: '' },
  'wf-tasks': {
    title: 'Actions clés',
    subtitle: '',
    primaryAction: '+ Action clé',
  },
  'wf-recurring': {
    title: 'Récurrences',
    subtitle: '',
    primaryAction: '+ Modèle',
  },
  'wf-projects': {
    title: 'Projets Workflow',
    subtitle: '',
    primaryAction: '+ Projet',
  },
  'wf-groups': {
    title: 'Groupes transverses',
    subtitle: '',
    primaryAction: '+ Groupe',
  },
  'wf-review': { title: 'Validations', subtitle: '' },
  'wf-drive': {
    title: 'Drive interne',
    subtitle: '',
    primaryAction: '+ Ressource',
  },
  'wf-admin': {
    title: 'Administration',
    subtitle: '',
    primaryAction: '+ Compte',
  },
  'wf-private': { title: 'Messages privés', subtitle: '' },
  'wf-reports': { title: 'Reporting & Analyses', subtitle: '' },
  'wf-account': { title: 'Mon compte', subtitle: 'Sécurité & sauvegardes' },
};

export const AppShell: React.FC<{
  onPrimaryAction: (page: AppPage) => void;
  children: React.ReactNode;
}> = ({ onPrimaryAction, children }) => {
  const {
    theme,
    toggleTheme,
    wf,
    currentUser,
    crm,
    currentPage,
    setCurrentPage,
    weekISO,
    setCommandOpen,
    notifications,
    readNotifs,
    markAllNotifsRead,
    exportBackup,
    logout,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const mgr = isManager(currentUser);
  const isWorkflowView = currentPage.startsWith('wf-');
  const [studioMode, setStudioMode] = useState<'crm' | 'wf'>(
    isWorkflowView || !mgr ? 'wf' : 'crm'
  );

  // Sync studio mode pill when page changes externally (e.g. Command Palette or Notifications)
  const effectiveMode: 'crm' | 'wf' = !mgr
    ? 'wf'
    : currentPage.startsWith('wf-')
    ? 'wf'
    : currentPage.startsWith('crm-')
    ? 'crm'
    : studioMode;

  const pendingValidationsCount = useMemo(() => {
    if (!wf || !currentUser) return 0;
    return getPendingValidations(wf, currentUser, weekISO).length;
  }, [wf, currentUser, weekISO]);

  const crmNavSections: { label: string; items: NavItemDef[] }[] = [
    {
      label: 'Principal',
      items: [
        {
          id: 'crm-dashboard',
          label: 'Tableau de Bord',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
        {
          id: 'crm-pipeline',
          label: 'Pipeline CRM',
          icon: <Kanban className="h-4 w-4" />,
          badge: crm.deals.length,
        },
        {
          id: 'crm-clients',
          label: 'Clients',
          icon: <Briefcase className="h-4 w-4" />,
          badge: crm.clients.length,
        },
        {
          id: 'crm-projets',
          label: 'Projets',
          icon: <FolderKanban className="h-4 w-4" />,
          badge: crm.projects.length,
        },
        {
          id: 'crm-taches',
          label: 'Tâches',
          icon: <CheckSquare className="h-4 w-4" />,
        },
      ],
    },
    {
      label: 'Finance',
      items: [
        {
          id: 'crm-facturation',
          label: 'Facturation',
          icon: <CreditCard className="h-4 w-4" />,
          badge: crm.invoices.filter((i) => i.status === 'late').length || undefined,
        },
        {
          id: 'crm-devis',
          label: 'Devis & Contrats',
          icon: <FileText className="h-4 w-4" />,
        },
        {
          id: 'crm-finance',
          label: 'Finance & Trésorerie',
          icon: <TrendingUp className="h-4 w-4" />,
        },
      ],
    },
    {
      label: 'Services & Pilotage',
      items: [
        {
          id: 'crm-marketing',
          label: 'Campagnes',
          icon: <Megaphone className="h-4 w-4" />,
        },
        {
          id: 'crm-rapports',
          label: 'Rapports & KPI',
          icon: <BarChart3 className="h-4 w-4" />,
        },
        {
          id: 'crm-equipe',
          label: 'Équipe & RH',
          icon: <Users className="h-4 w-4" />,
        },
        {
          id: 'crm-parametres',
          label: 'Paramètres',
          icon: <Settings className="h-4 w-4" />,
        },
      ],
    },
  ];

  const wfNavItems: NavItemDef[] = !mgr
    ? [
        { id: 'wf-dashboard', label: 'Mon espace', icon: <Compass className="h-4 w-4" /> },
        { id: 'wf-messages', label: 'Communications', icon: <MessageSquare className="h-4 w-4" /> },
        { id: 'wf-goals', label: 'Mes objectifs', icon: <Target className="h-4 w-4" /> },
        { id: 'wf-tasks', label: 'Mes actions', icon: <CheckSquare className="h-4 w-4" /> },
        { id: 'wf-projects', label: 'Mes projets', icon: <FolderKanban className="h-4 w-4" /> },
        { id: 'wf-groups', label: 'Mes groupes', icon: <Users className="h-4 w-4" /> },
        { id: 'wf-drive', label: 'Drive interne', icon: <HardDrive className="h-4 w-4" /> },
        { id: 'wf-private', label: 'Message au RO', icon: <MessageSquareLock className="h-4 w-4" /> },
        { id: 'wf-reports', label: 'Mon analyse', icon: <BarChart3 className="h-4 w-4" /> },
        { id: 'wf-account', label: 'Mon compte', icon: <UserCircle2 className="h-4 w-4" /> },
      ]
    : [
        {
          id: 'wf-dashboard',
          label: currentUser?.role === 'ceo' ? 'Vision globale' : 'Vue opérationnelle',
          icon: <Compass className="h-4 w-4" />,
        },
        { id: 'wf-messages', label: 'Communications', icon: <MessageSquare className="h-4 w-4" /> },
        { id: 'wf-team', label: 'Équipe & effectifs', icon: <Users className="h-4 w-4" /> },
        { id: 'wf-goals', label: 'Objectifs', icon: <Target className="h-4 w-4" /> },
        { id: 'wf-tasks', label: 'Actions clés', icon: <CheckSquare className="h-4 w-4" /> },
        { id: 'wf-recurring', label: 'Récurrences', icon: <Repeat className="h-4 w-4" /> },
        { id: 'wf-projects', label: 'Projets', icon: <FolderKanban className="h-4 w-4" /> },
        { id: 'wf-groups', label: 'Groupes', icon: <Users className="h-4 w-4" /> },
        {
          id: 'wf-review',
          label: 'Validations',
          icon: <FileCheck2 className="h-4 w-4" />,
          badge: pendingValidationsCount || undefined,
        },
        { id: 'wf-drive', label: 'Drive interne', icon: <HardDrive className="h-4 w-4" /> },
        { id: 'wf-admin', label: 'Administration', icon: <Shield className="h-4 w-4" /> },
        ...(currentUser?.role === 'ro'
          ? [
              {
                id: 'wf-private' as AppPage,
                label: 'Messages privés',
                icon: <MessageSquareLock className="h-4 w-4" />,
              },
              {
                id: 'wf-reports' as AppPage,
                label: 'Reporting',
                icon: <BarChart3 className="h-4 w-4" />,
              },
            ]
          : []),
        { id: 'wf-account', label: 'Mon compte', icon: <LockKeyhole className="h-4 w-4" /> },
      ];

  const pageMeta = PAGE_TITLES[currentPage];
  const weekRangeLabel = `${formatDateFR(weekISO)} — ${formatDateFR(
    addDaysISO(weekISO, 4)
  )}`;
  const headerSubtitle = isWorkflowView
    ? pageMeta.subtitle || weekRangeLabel
    : pageMeta.subtitle;

  const showPrimaryBtn = Boolean(
    pageMeta.primaryAction && (!isWorkflowView || mgr)
  );

  const unreadCount = notifications.filter((n) => !readNotifs.includes(n.id)).length;

  const handleModeSwitch = (mode: 'crm' | 'wf') => {
    setStudioMode(mode);
    setCurrentPage(mode === 'crm' ? 'crm-dashboard' : 'wf-dashboard');
  };

  const renderSidebarBody = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="hairline-b flex items-center justify-between px-4 py-5">
        {(!collapsed || isMobile) && (
          <div>
            <div className="font-editorial text-xl font-bold tracking-tight text-[var(--text-primary)]">
              skaii
              <span className="font-normal italic text-[var(--text-muted)]">.service</span>
            </div>
            <div className="mt-0.5 text-[9.5px] font-semibold tracking-[0.2em] text-[var(--text-muted)] uppercase">
              CRM · Cuisine interne
            </div>
          </div>
        )}
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Développer le menu' : 'Réduire le menu'}
            className="mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mode Switcher for Managers */}
      {mgr && (!collapsed || isMobile) && (
        <div className="px-3 pt-4">
          <div className="grid grid-cols-2 rounded-xl bg-[var(--bg-surface-muted)] p-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('crm')}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                effectiveMode === 'crm'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Studio CRM
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('wf')}
              className={`relative flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                effectiveMode === 'wf'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Workflow
              {pendingValidationsCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-amber)] px-1 text-[10px] font-bold text-white">
                  {pendingValidationsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      )}

      {mgr && collapsed && !isMobile && (
        <div className="px-2 pt-3">
          <button
            type="button"
            onClick={() => handleModeSwitch(effectiveMode === 'crm' ? 'wf' : 'crm')}
            title={`Basculer vers ${effectiveMode === 'crm' ? 'Workflow' : 'Studio CRM'}`}
            className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--bg-surface-muted)] py-2 text-[var(--text-primary)]"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Sections */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {effectiveMode === 'crm' ? (
          crmNavSections.map((sec) => (
            <div key={sec.label}>
              {(!collapsed || isMobile) && (
                <div className="mb-1.5 px-2.5 text-[9.5px] font-semibold tracking-[0.18em] text-[var(--text-muted)] uppercase">
                  {sec.label}
                </div>
              )}
              <div className="space-y-0.5">
                {sec.items.map((item) => {
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed && !isMobile ? item.label : undefined}
                      onClick={() => {
                        setCurrentPage(item.id);
                        setMobileOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition ${
                        active
                          ? 'bg-[var(--bg-invert)] font-medium text-[var(--text-invert)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                      } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {(!collapsed || isMobile) && (
                        <>
                          <span className="flex-1 truncate text-left">{item.label}</span>
                          {item.badge !== undefined && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                active
                                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                                  : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div>
            {(!collapsed || isMobile) && (
              <div className="mb-1.5 px-2.5 text-[9.5px] font-semibold tracking-[0.18em] text-[var(--text-muted)] uppercase">
                Workflow · {currentUser ? ROLE_LABELS[currentUser.role].split(' — ')[0] : ''}
              </div>
            )}
            <div className="space-y-0.5">
              {wfNavItems.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed && !isMobile ? item.label : undefined}
                    onClick={() => {
                      setCurrentPage(item.id);
                      setMobileOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition ${
                      active
                        ? 'bg-[var(--bg-invert)] font-medium text-[var(--text-invert)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                    } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badge !== undefined && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              active
                                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                                : 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Footer User Card */}
      {currentUser && (
        <div className="hairline-t p-3">
          <div
            className={`flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-[var(--bg-surface-muted)] ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setCurrentPage('wf-account');
                setMobileOpen(false);
              }}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
              title="Mon compte & sécurité"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-invert)] text-xs font-bold text-[var(--text-invert)]">
                {getInitials(currentUser.name)}
              </div>
              {(!collapsed || isMobile) && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {currentUser.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {currentUser.role === 'team' && currentUser.dept
                      ? currentUser.dept
                      : ROLE_LABELS[currentUser.role].split(' — ')[0]}
                  </div>
                </div>
              )}
            </button>
            {(!collapsed || isMobile) && (
              <button
                type="button"
                onClick={logout}
                title="Déconnexion"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--accent-red-soft)] hover:text-[var(--accent-red)]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-app)]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hairline-r hidden shrink-0 flex-col bg-[var(--bg-surface)] transition-all duration-200 lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[266px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="hairline-r h-full w-[276px] bg-[var(--bg-surface)]">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <header className="no-print hairline-b flex h-16 shrink-0 items-center gap-3 bg-[var(--bg-surface)] px-4 sm:px-7">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-editorial truncate text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
                {pageMeta.title}
              </h1>
              {headerSubtitle && (
                <span className="hidden truncate text-sm italic text-[var(--text-muted)] sm:inline">
                  {headerSubtitle}
                </span>
              )}
            </div>
          </div>

          {/* Search / Command Trigger */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] md:flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Rechercher…</span>
            <kbd className="font-code rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={exportBackup}
            className="hidden sm:inline-flex"
            title="Exporter sauvegarde JSON"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Export
          </Button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--accent-red)] ring-2 ring-[var(--bg-surface)]" />
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setNotifOpen(false)}
                />
                <div
                  className="surface-card animate-view absolute right-0 z-40 mt-2 w-80 p-3"
                  style={{ boxShadow: 'var(--shadow-elevated)' }}
                >
                  <div className="hairline-b mb-2 flex items-center justify-between pb-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Centre d’alertes ({unreadCount})
                    </span>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotifsRead}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" />
                        Tout lire
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      Aucune alerte active pour le moment.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {notifications.map((n) => {
                        const isRead = readNotifs.includes(n.id);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setCurrentPage(n.targetPage);
                              setNotifOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-2.5 text-left transition hover:bg-[var(--bg-surface-muted)] ${
                              isRead ? 'opacity-65' : ''
                            }`}
                          >
                            <span
                              className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                                n.tone === 'red'
                                  ? 'bg-[var(--accent-red)]'
                                  : n.tone === 'amber'
                                  ? 'bg-[var(--accent-amber)]'
                                  : 'bg-[var(--accent-blue)]'
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[var(--text-primary)]">
                                {n.title}
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                                {n.detail}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {showPrimaryBtn && pageMeta.primaryAction && (
            <Button
              size="sm"
              onClick={() => onPrimaryAction(currentPage)}
              className="px-3.5 py-2"
            >
              {pageMeta.primaryAction.startsWith('+') ? (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {pageMeta.primaryAction.replace('+ ', '')}
                  </span>
                </>
              ) : (
                <span>{pageMeta.primaryAction}</span>
              )}
            </Button>
          )}
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
};
