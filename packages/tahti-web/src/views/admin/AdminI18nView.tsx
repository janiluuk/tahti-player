import { useTranslation } from '@tahti-player/i18n';
import { ViewShell } from '@tahti-player/ui';

import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { StudioPanel } from '../../components/StudioPanel';

export function AdminI18nView() {
  const { t } = useTranslation(['web', 'admin']);

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/i18n">
          <div className="flex max-w-4xl flex-col gap-6">
            <ViewShell
              title={t('admin:adminI18nView.languages')}
              subtitle={t('admin:adminPages.i18nDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              <StudioPanel>
                <p className="text-foreground-secondary text-sm" role="status">
                  {t('admin:adminI18nView.notAvailableYetThisServer')}
                </p>
              </StudioPanel>
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
