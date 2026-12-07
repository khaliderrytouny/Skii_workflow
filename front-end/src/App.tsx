import React, { useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { CrmClientsView } from './components/crm/CrmClientsView';
import { CrmCreateModal, type CrmModalKind } from './components/crm/CrmCreateModal';
import { CrmDashboardView } from './components/crm/CrmDashboardView';
import {
  CrmFinanceView,
  CrmInvoicesView,
  CrmQuotesView,
} from './components/crm/CrmFinanceAndBillingView';
import {
  CrmMarketingView,
  CrmReportsView,
  CrmSettingsView,
  CrmTeamView,
} from './components/crm/CrmGrowthAndAdminView';
import { CrmPipelineView } from './components/crm/CrmPipelineView';
import {
  CrmProjectsView,
  CrmTasksKanbanView,
} from './components/crm/CrmProjectsAndTasksView';
import { AppShell } from './components/layout/AppShell';
import { CommandPalette } from './components/layout/CommandPalette';
import { ToastContainer } from './components/ui/ToastContainer';
import {
  type WorkflowModalIntent,
  WorkflowRouter,
} from './components/workflow/WorkflowAllViews';
import { WorkflowModals } from './components/workflow/WorkflowModals';
import { AppProvider, useApp } from './context/AppContext';
import type { AppPage } from './types';

const WorkspaceRoot: React.FC = () => {
  const { currentUser, currentPage, exportBackup } = useApp();
  const [wfModal, setWfModal] = useState<WorkflowModalIntent>(null);
  const [crmModal, setCrmModal] = useState<CrmModalKind>(null);

  const handlePrimaryAction = (page: AppPage) => {
    switch (page) {
      case 'crm-dashboard':
      case 'crm-clients':
        setCrmModal('client');
        break;
      case 'crm-pipeline':
        setCrmModal('deal');
        break;
      case 'crm-projets':
        setCrmModal('project');
        break;
      case 'crm-taches':
        setCrmModal('kanban');
        break;
      case 'crm-facturation':
        setCrmModal('invoice');
        break;
      case 'crm-devis':
        setCrmModal('quote');
        break;
      case 'crm-marketing':
        setCrmModal('campaign');
        break;
      case 'crm-equipe':
        setCrmModal('member');
        break;
      case 'crm-finance':
        exportBackup();
        break;
      case 'crm-rapports':
        window.print();
        break;
      case 'wf-messages':
        setWfModal({ type: 'msg' });
        break;
      case 'wf-tasks':
        setWfModal({ type: 'task' });
        break;
      case 'wf-recurring':
        setWfModal({ type: 'tpl' });
        break;
      case 'wf-projects':
        setWfModal({ type: 'space', kind: 'project' });
        break;
      case 'wf-groups':
        setWfModal({ type: 'space', kind: 'group' });
        break;
      case 'wf-drive':
        setWfModal({ type: 'res' });
        break;
      case 'wf-admin':
        setWfModal({ type: 'user' });
        break;
      default:
        break;
    }
  };

  if (!currentUser) {
    return (
      <>
        <AuthScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <AppShell onPrimaryAction={handlePrimaryAction}>
        {currentPage.startsWith('wf-') ? (
          <WorkflowRouter onOpenWfModal={setWfModal} />
        ) : (
          <>
            {currentPage === 'crm-dashboard' && <CrmDashboardView />}
            {currentPage === 'crm-pipeline' && (
              <CrmPipelineView onOpenCreate={() => setCrmModal('deal')} />
            )}
            {currentPage === 'crm-clients' && (
              <CrmClientsView onOpenCreate={() => setCrmModal('client')} />
            )}
            {currentPage === 'crm-projets' && (
              <CrmProjectsView onOpenCreate={() => setCrmModal('project')} />
            )}
            {currentPage === 'crm-taches' && (
              <CrmTasksKanbanView onOpenCreate={() => setCrmModal('kanban')} />
            )}
            {currentPage === 'crm-facturation' && (
              <CrmInvoicesView onOpenCreate={() => setCrmModal('invoice')} />
            )}
            {currentPage === 'crm-devis' && (
              <CrmQuotesView onOpenCreate={() => setCrmModal('quote')} />
            )}
            {currentPage === 'crm-finance' && <CrmFinanceView />}
            {currentPage === 'crm-marketing' && (
              <CrmMarketingView onOpenCreate={() => setCrmModal('campaign')} />
            )}
            {currentPage === 'crm-rapports' && <CrmReportsView />}
            {currentPage === 'crm-equipe' && (
              <CrmTeamView onOpenCreate={() => setCrmModal('member')} />
            )}
            {currentPage === 'crm-parametres' && <CrmSettingsView />}
          </>
        )}
      </AppShell>

      <WorkflowModals intent={wfModal} onClose={() => setWfModal(null)} />
      <CrmCreateModal kind={crmModal} onClose={() => setCrmModal(null)} />
      <CommandPalette />
      <ToastContainer />
    </>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <WorkspaceRoot />
  </AppProvider>
);

export default App;
