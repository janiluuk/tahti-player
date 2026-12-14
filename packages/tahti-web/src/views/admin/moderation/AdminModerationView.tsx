import { useNavigate } from '@tanstack/react-router';
import {
  FileWarningIcon,
  FlagIcon,
  LightbulbIcon,
  MailIcon,
  PaletteIcon,
  RadioIcon,
  ScaleIcon,
  ShieldAlertIcon,
  TicketIcon,
  UsersIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { FilterChips, ViewShell } from '@tahti-player/ui';

import {
  fetchAdminContentReports,
  fetchAdminDashboard,
  fetchAdminFeatureRequests,
  fetchAdminMissedShows,
  fetchAdminRadioSubmissions,
  fetchAdminRightsChecks,
  fetchAdminThemes,
  type AdminDashboard,
} from '../../../api/admin';
import { fetchAdminPatternFraudAppeals } from '../../../api/pattern-fraud-appeals';
import { AdminGate } from '../../../components/AdminGate';
import { AdminPageLayout } from '../../../components/AdminNav';
import { peekSnapshot } from '../../../lib/useSnapshotFetch';
import { AdminMissedShowsPanel } from '../AdminMissedShowsView';
import { AdminRightsReviewPanel } from '../AdminRightsReviewView';
import {
  ADMIN_MODERATION_TABS,
  DEFAULT_ADMIN_MODERATION_TAB,
  inboxChipSelected,
  isAdminModerationTabId,
  type AdminModerationTabId,
} from './moderationNav';
import { AppealsTab } from './tabs/AppealsTab';
import { BetaTab } from './tabs/BetaTab';
import { ContentReportsTab } from './tabs/ContentReportsTab';
import { FeatureRequestsTab } from './tabs/FeatureRequestsTab';
import { MailTab } from './tabs/MailTab';
import { RadioSubmissionsTab } from './tabs/RadioSubmissionsTab';
import { SupportTab } from './tabs/SupportTab';
import { ThemesTab } from './tabs/ThemesTab';

function tabContent(id: AdminModerationTabId) {
  switch (id) {
    case 'mail':
      return <MailTab />;
    case 'support':
      return <SupportTab />;
    case 'beta':
      return <BetaTab />;
    case 'radio-submissions':
      return <RadioSubmissionsTab />;
    case 'content-reports':
      return <ContentReportsTab />;
    case 'feature-requests':
      return <FeatureRequestsTab />;
    case 'missed-shows':
      return <AdminMissedShowsPanel />;
    case 'rights':
      return <AdminRightsReviewPanel />;
    case 'themes':
      return <ThemesTab />;
    case 'appeals':
      return <AppealsTab />;
  }
}

const MODERATION_TAB_ICONS: Record<AdminModerationTabId, typeof UsersIcon> = {
  mail: MailIcon,
  support: TicketIcon,
  beta: UsersIcon,
  'radio-submissions': RadioIcon,
  'content-reports': FlagIcon,
  'feature-requests': LightbulbIcon,
  'missed-shows': FileWarningIcon,
  rights: ShieldAlertIcon,
  themes: PaletteIcon,
  appeals: ScaleIcon,
};

/** One page, one tab per review queue: Support, Beta applications, Radio
 * submissions, Selects, Content reports, Feature requests — see
 * moderationNav.ts. These used to be six standalone `/admin/*` routes; they
 * now redirect into `/admin/moderation/$tab` (router.tsx), which is the
 * canonical, addressable URL for each tab — same convention as
 * `/settings/$section` (SettingsView).
 * Headless UI's Tabs unmount inactive panels by default, so switching tabs
 * here re-fetches that queue rather than loading all six up front. */
export function AdminModerationView({ tab }: { tab?: AdminModerationTabId }) {
  const { t } = useTranslation(['web', 'admin']);
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState<number>();
  const [queueCounts, setQueueCounts] = useState<
    Partial<Record<AdminModerationTabId, number>>
  >({});
  const active = isAdminModerationTabId(tab)
    ? tab
    : DEFAULT_ADMIN_MODERATION_TAB;

  useEffect(() => {
    let cancelled = false;
    const applyCounts = (
      dashboard: AdminDashboard,
      radio: Awaited<ReturnType<typeof fetchAdminRadioSubmissions>>,
      reports: Awaited<ReturnType<typeof fetchAdminContentReports>>,
      features: Awaited<ReturnType<typeof fetchAdminFeatureRequests>>,
      missed: Awaited<ReturnType<typeof fetchAdminMissedShows>>,
      themes: Awaited<ReturnType<typeof fetchAdminThemes>>,
      appeals: Awaited<ReturnType<typeof fetchAdminPatternFraudAppeals>>,
      rights: Awaited<ReturnType<typeof fetchAdminRightsChecks>>,
    ) => {
      const support = dashboard.kpis.openTickets;
      const beta = dashboard.kpis.betaQueue;
      const radioCount = radio.data.length;
      const reportsCount = reports.data.length;
      const featuresCount = features.data.length;
      const missedCount = missed.data.length;
      const themesCount = themes.ok ? themes.themes.length : 0;
      const appealsCount = appeals.data.length;
      const rightsCount = rights.data.heldCount;
      setQueueCounts({
        support,
        beta,
        'radio-submissions': radioCount,
        'content-reports': reportsCount,
        'feature-requests': featuresCount,
        'missed-shows': missedCount,
        themes: themesCount,
        appeals: appealsCount,
        rights: rightsCount,
      });
      setPendingCount(
        support +
          beta +
          radioCount +
          reportsCount +
          featuresCount +
          missedCount +
          themesCount +
          appealsCount +
          rightsCount,
      );
    };

    const cached = peekSnapshot<AdminDashboard>('admin-dashboard');
    const dashboardInitial = cached
      ? Promise.resolve({
          data: cached,
          meta: { source: 'api' as const },
        })
      : fetchAdminDashboard();

    void Promise.all([
      dashboardInitial,
      fetchAdminRadioSubmissions(),
      fetchAdminContentReports('OPEN'),
      fetchAdminFeatureRequests('OPEN'),
      fetchAdminMissedShows('OPEN'),
      fetchAdminThemes('PENDING_REVIEW'),
      fetchAdminPatternFraudAppeals('OPEN'),
      fetchAdminRightsChecks('held'),
    ]).then(
      ([
        dashboard,
        radio,
        reports,
        features,
        missed,
        themes,
        appeals,
        rights,
      ]) => {
        if (cancelled) {
          return;
        }
        applyCounts(
          dashboard.data,
          radio,
          reports,
          features,
          missed,
          themes,
          appeals,
          rights,
        );
      },
    );
    if (cached) {
      void fetchAdminDashboard().then((dashboard) => {
        if (cancelled) {
          return;
        }
        setQueueCounts((counts) => ({
          ...counts,
          support: dashboard.data.kpis.openTickets,
          beta: dashboard.data.kpis.betaQueue,
        }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AdminGate>
      <div className="admin-moderation-layout px-1 py-2">
        <AdminPageLayout
          current="/admin/moderation"
          moderationPendingCount={pendingCount}
        >
          <div className="flex max-w-5xl flex-col gap-6">
            <FilterChips
              aria-label={t('admin:adminModeration.queuesAria')}
              selected={inboxChipSelected(active)}
              onChange={(id) => {
                if (!isAdminModerationTabId(id)) {
                  return;
                }
                void navigate({
                  to: '/admin/moderation/$tab',
                  params: { tab: id },
                });
              }}
              items={ADMIN_MODERATION_TABS.map((item) => {
                const Icon = MODERATION_TAB_ICONS[item.id];
                const count = queueCounts[item.id];
                const label = t(item.labelKey);
                return {
                  id: item.id,
                  label: count ? `${label} (${count})` : label,
                  icon: <Icon size={14} aria-hidden />,
                };
              })}
            />
            <ViewShell
              title={t('admin:adminModeration.inbox')}
              subtitle={t('admin:adminPages.moderationDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              {tabContent(active)}
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
