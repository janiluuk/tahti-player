import { ExternalLinkIcon, RefreshCwIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, ExternalLink, ViewShell } from '@tahti-player/ui';

import {
  fetchAdminPluginList,
  type AdminPluginListRow,
} from '../../api/admin/admin-registry-plugins';
import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { useSnapshotFetch } from '../../lib/useSnapshotFetch';

const REGISTRY_HOME =
  'https://github.com/janiluuk/tahti-registry/blob/master/plugins.json';

function statusBadge(row: AdminPluginListRow) {
  if (row.status === 'update available') {
    return (
      <Badge variant="pill" color="orange">
        {row.status}
      </Badge>
    );
  }
  if (row.status === 'installed') {
    return (
      <Badge variant="pill" color="green">
        {row.status}
      </Badge>
    );
  }
  return (
    <Badge variant="pill" color="secondary">
      {row.status}
    </Badge>
  );
}

export function AdminPluginsView() {
  const { t } = useTranslation(['web', 'admin']);
  const snapshot = useSnapshotFetch('admin-plugins-registry', async () => {
    const result = await fetchAdminPluginList();
    return result.data;
  });

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/plugins">
          <div className="flex max-w-5xl flex-col gap-6">
            <ViewShell
              title={t('admin:adminPages.plugins')}
              subtitle={t('admin:adminPages.pluginsDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
              actions={
                <div className="flex flex-wrap gap-2">
                  <ExternalLink
                    href={REGISTRY_HOME}
                    className="inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline"
                  >
                    <ExternalLinkIcon size={14} aria-hidden />
                    {t('admin:adminPlugins.openRegistry')}
                  </ExternalLink>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={snapshot.retry}
                    disabled={snapshot.loading}
                  >
                    <RefreshCwIcon size={14} aria-hidden />
                    {t('admin:adminPlugins.refresh')}
                  </Button>
                </div>
              }
            >
              {snapshot.loading ? (
                <PageLoading label={t('admin:adminPlugins.loading')} />
              ) : !snapshot.data ? (
                <PageError
                  description={t('admin:adminPlugins.loadError')}
                  onRetry={snapshot.retry}
                />
              ) : snapshot.data.length === 0 ? (
                <PageEmpty title={t('admin:adminPlugins.empty')} />
              ) : (
                <StudioPanel>
                  <table
                    className="w-full text-sm"
                    data-testid="admin-plugins-table"
                  >
                    <thead>
                      <tr className="text-foreground-secondary text-left text-xs uppercase">
                        <th className="py-2 font-medium">
                          {t('admin:adminPlugins.name')}
                        </th>
                        <th className="py-2 font-medium">
                          {t('admin:adminPlugins.category')}
                        </th>
                        <th className="py-2 font-medium">
                          {t('admin:adminPlugins.catalogVersion')}
                        </th>
                        <th className="py-2 font-medium">
                          {t('admin:adminPlugins.status')}
                        </th>
                        <th className="py-2 font-medium">
                          {t('admin:adminPlugins.moderation')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.data.map((row) => (
                        <tr
                          key={row.id}
                          className="border-border border-t"
                          data-testid={`admin-plugin-${row.id}`}
                        >
                          <td className="py-2">
                            <div className="font-medium">{row.name}</div>
                            <div className="text-foreground-secondary font-mono text-xs">
                              {row.id}
                            </div>
                          </td>
                          <td className="py-2">{row.category}</td>
                          <td className="py-2 tabular-nums">{row.version}</td>
                          <td className="py-2">{statusBadge(row)}</td>
                          <td className="py-2">
                            {row.moderationStatus ?? '—'}
                            {row.installedVersion ? (
                              <div className="text-foreground-secondary text-xs">
                                {t('admin:adminPlugins.installedVersion', {
                                  version: row.installedVersion,
                                })}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </StudioPanel>
              )}
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
