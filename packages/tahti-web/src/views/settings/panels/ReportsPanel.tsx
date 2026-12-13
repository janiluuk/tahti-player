import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, ButtonLink } from '@tahti-player/ui';

import {
  fetchMyReports,
  fetchReportsAboutMe,
  type MyContentReport,
} from '../../../api/content-reports';
import { ListingDate } from '../../../components/ListingDate';
import { PageEmpty, PageLoading } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { useAuthStore } from '../../../stores/authStore';
import { useSettingsModalStore } from '../../../stores/settingsModalStore';

const STATUS_COLOR = {
  OPEN: 'yellow',
  REVIEWING: 'cyan',
  ACTIONED: 'green',
  DISMISSED: 'secondary',
} as const;

function ReportList({
  reports,
  emptyTitle,
}: {
  reports: MyContentReport[] | null;
  emptyTitle: string;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const closeSettings = useSettingsModalStore((s) => s.close);
  if (!reports) {
    return <PageLoading label={t('settings:myReports.loading')} />;
  }
  if (reports.length === 0) {
    return <PageEmpty title={emptyTitle} />;
  }
  return (
    <ul className="divide-border divide-y">
      {reports.map((report) => (
        <li
          key={report.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm first:pt-0 last:pb-0"
        >
          <span className="min-w-0 flex-1">
            {report.targetUrl ? (
              <ButtonLink
                to={report.targetUrl}
                variant="text"
                size="sm"
                className="h-auto p-0 font-bold"
                onClick={closeSettings}
              >
                {report.targetLabel ?? t('settings:myReports.removed')}
              </ButtonLink>
            ) : (
              <span className="font-bold">
                {report.targetLabel ?? t('settings:myReports.removed')}
              </span>
            )}
            <span className="text-foreground-secondary block text-xs">
              {t(`settings:myReports.reason.${report.reason}`)} ·{' '}
              <ListingDate value={report.createdAt} />
            </span>
          </span>
          <Badge variant="pill" color={STATUS_COLOR[report.status]}>
            {t(`settings:myReports.status.${report.status}`)}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** Settings → Account → Reports: what you reported and what was reported
 * about your work, with where each stands. Never who reported you. */
export function ReportsPanel() {
  const { t } = useTranslation(['web', 'settings']);
  const hasChannel = useAuthStore((s) => Boolean(s.user?.channel));
  const [mine, setMine] = useState<MyContentReport[] | null>(null);
  const [aboutMe, setAboutMe] = useState<MyContentReport[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchMyReports().then((res) => {
      if (!cancelled) {
        setMine(res.data);
      }
    });
    if (hasChannel) {
      void fetchReportsAboutMe().then((res) => {
        if (!cancelled) {
          setAboutMe(res.data);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [hasChannel]);

  return (
    <div className="flex flex-col gap-4">
      <StudioPanel
        title={t('settings:myReports.filedTitle')}
        description={t('settings:myReports.filedDescription')}
      >
        <ReportList
          reports={mine}
          emptyTitle={t('settings:myReports.filedEmpty')}
        />
      </StudioPanel>
      {hasChannel && (
        <StudioPanel
          title={t('settings:myReports.aboutTitle')}
          description={t('settings:myReports.aboutDescription')}
        >
          <ReportList
            reports={aboutMe}
            emptyTitle={t('settings:myReports.aboutEmpty')}
          />
        </StudioPanel>
      )}
    </div>
  );
}
