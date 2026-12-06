import { FileTextIcon, MapIcon, PuzzleIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { HubCards, ViewShell } from '@tahti-player/ui';

import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { renderHubLink } from '../../components/HubLink';
import { AdminTestNotificationPanel } from './AdminTestNotificationPanel';

/** Platform → Diagnostics: Logs, Orphan pages and Map as hub cards, and
 * the test notification sender. */
export function AdminDiagnosticsView() {
  const { t } = useTranslation(['web', 'admin']);
  const items = [
    {
      id: 'logs',
      href: '/admin/logs',
      icon: FileTextIcon,
      title: t('admin:adminPages.logs'),
      description: t('admin:adminPages.logsDescription'),
    },
    {
      id: 'orphan-pages',
      href: '/admin/orphan-pages',
      icon: PuzzleIcon,
      title: t('admin:adminPages.orphanPages'),
      description: t('admin:adminPages.orphanPagesDescription'),
    },
    {
      id: 'map',
      href: '/admin/map',
      icon: MapIcon,
      title: t('admin:adminPages.map'),
      description: t('admin:adminPages.mapDescription'),
    },
  ];

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/diagnostics">
          <div className="flex max-w-5xl flex-col gap-4">
            <ViewShell
              title={t('admin:adminPages.diagnostics')}
              subtitle={t('admin:adminPages.diagnosticsDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              <HubCards
                aria-label={t('admin:adminDiagnosticsView.toolsAria')}
                items={items}
                renderLink={renderHubLink}
              />
              <AdminTestNotificationPanel />
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
