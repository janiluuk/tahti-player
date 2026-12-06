import { useSearch } from '@tanstack/react-router';
import {
  ActivityIcon,
  ContainerIcon,
  ExternalLinkIcon,
  HistoryIcon,
  MonitorIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Alert,
  ButtonAnchor,
  LogViewer,
  Tabs,
  ViewShell,
  type LogEntryData,
} from '@tahti-player/ui';

import {
  fetchAdminDashboard,
  type AdminAuditRow,
  type AdminDashboard,
} from '../../api/admin';
import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import {
  GRAFANA_DASHBOARDS,
  grafanaDashboardUrl,
  grafanaExploreLogsUrl,
} from '../../lib/grafanaMonitoring';
import { peekSnapshot } from '../../lib/useSnapshotFetch';
import { webT } from '../../lib/webT';
import { AdminActivityView } from './AdminActivityView';
import { ClientLogsPanel } from './monitoring/ClientLogsPanel';
import { ContainerLogsPanel } from './monitoring/ContainerLogsPanel';

const TAB_IDS = ['activity', 'containers', 'client', 'recent-audit'] as const;
type LogsTabId = (typeof TAB_IDS)[number];

function toAuditLogEntry(entry: AdminAuditRow): LogEntryData {
  return {
    id: entry.id,
    timestamp: new Date(entry.createdAt),
    level: 'info',
    target: 'audit',
    source: { type: 'core', scope: entry.action },
    message: webT()('strings50n.actorId', { id: entry.actorId }),
  };
}

function RecentAuditEntries() {
  const { t } = useTranslation(['web', 'admin']);
  const [entries, setEntries] = useState<AdminAuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const cached = peekSnapshot<AdminDashboard>('admin-dashboard');
    if (cached?.audit.length) {
      setEntries(cached.audit);
      setLoading(false);
    }
    void fetchAdminDashboard().then((result) => {
      if (cancelled) {
        return;
      }
      setEntries(result.data.audit);
      setLoadError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const logs = entries.map(toAuditLogEntry);
  const scopes = [...new Set(logs.map((l) => l.source.scope))].sort();

  return (
    <StudioPanel title={t('admin:adminLogsView.recentAuditEntries')}>
      {loading ? (
        <PageLoading label={t('admin:loading.loadingRecentAuditEntries')} />
      ) : loadError && entries.length === 0 ? (
        <PageError
          title={t('admin:loadErrors.couldNotLoadRecentAuditEntries')}
          description={loadError}
          onRetry={() => {
            setLoading(true);
            setAttempt((n) => n + 1);
          }}
        />
      ) : entries.length === 0 ? (
        <PageEmpty title={t('admin:empties.noAuditEntries')} />
      ) : (
        <div className="h-[50vh]">
          <LogViewer.Root
            logs={logs}
            scopes={scopes}
            onClear={() => {}}
            onExport={() => {}}
            onOpenLogFolder={() => {}}
          >
            <div className="flex flex-wrap items-center gap-4">
              <LogViewer.SearchInput />
              <LogViewer.DateRangeFilter />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <LogViewer.ScopeFilter />
              <LogViewer.EntryCount />
            </div>
            <LogViewer.VirtualizedList />
            <LogViewer.EntryDetailDialog />
          </LogViewer.Root>
        </div>
      )}
    </StudioPanel>
  );
}

function parseLogsTab(
  tab: string | undefined,
  service: string | undefined,
): LogsTabId {
  if (
    tab === 'containers' ||
    tab === 'client' ||
    tab === 'recent-audit' ||
    tab === 'activity'
  ) {
    return tab;
  }
  if (service) {
    return 'containers';
  }
  return 'activity';
}

export function AdminLogsView() {
  const { t } = useTranslation(['web', 'admin']);
  const search = useSearch({ strict: false }) as {
    tab?: string;
    service?: string;
  };
  const initialTab = parseLogsTab(search.tab, search.service);
  const [selectedIndex, setSelectedIndex] = useState(() =>
    TAB_IDS.indexOf(initialTab),
  );

  useEffect(() => {
    setSelectedIndex(TAB_IDS.indexOf(parseLogsTab(search.tab, search.service)));
  }, [search.tab, search.service]);

  const containerLogs = useMemo(
    () => (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <ButtonAnchor
            href={grafanaExploreLogsUrl(search.service)}
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="secondary"
          >
            {t('admin:adminLogsView.openInGrafanaExplore')}
            <ExternalLinkIcon size={12} aria-hidden className="ml-1" />
          </ButtonAnchor>
          <ButtonAnchor
            href={grafanaDashboardUrl(GRAFANA_DASHBOARDS.docker.uid)}
            target="_blank"
            rel="noreferrer"
            size="sm"
            variant="text"
          >
            {t('admin:adminLogsView.dockerMetrics')}
            <ExternalLinkIcon size={12} aria-hidden className="ml-1" />
          </ButtonAnchor>
        </div>
        {search.service ? (
          <Alert tone="neutral">
            Filtering container logs for “{search.service}”.
          </Alert>
        ) : null}
        <ContainerLogsPanel
          service={search.service}
          heightClassName="h-[70vh]"
        />
      </div>
    ),
    [search.service],
  );

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/logs" parent="diagnostics">
          <div className="flex max-w-6xl flex-col gap-6">
            <ViewShell
              title={t('admin:adminLogsView.logs')}
              subtitle={t('admin:adminPages.logsDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              <Tabs
                selectedIndex={selectedIndex}
                onChange={setSelectedIndex}
                items={[
                  {
                    id: 'activity',
                    label: t('admin:adminLogsViewMore.auditEvents'),
                    icon: <ActivityIcon size={14} />,
                    content: <AdminActivityView />,
                  },
                  {
                    id: 'containers',
                    label: t('admin:adminLogsViewMore.containerLogs'),
                    icon: <ContainerIcon size={14} />,
                    content: containerLogs,
                  },
                  {
                    id: 'client',
                    label: t('admin:adminLogsViewMore.clientLogs'),
                    icon: <MonitorIcon size={14} />,
                    content: <ClientLogsPanel />,
                  },
                  {
                    id: 'recent-audit',
                    label: t('admin:adminLogsViewMore.recentAudit'),
                    icon: <HistoryIcon size={14} />,
                    content: <RecentAuditEntries />,
                  },
                ]}
              />
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
