import { ExternalLinkIcon, EyeIcon, PercentIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { StatTile } from '@tahti-player/ui';

import {
  fetchReleaseSmartLinkAnalytics,
  type ReleaseSmartLinkAnalytics,
} from '../../../api/release-analytics';
import { PageError } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { dspServiceLabel } from '../../../lib/dspServices';
import { dateLocaleTag } from '../../../lib/locale';
import { STUDIO_METRIC_TONES } from '../stats/metricTones';

export function ReleaseSmartLinkStats({ releaseId }: { releaseId: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const [stats, setStats] = useState<ReleaseSmartLinkAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetchReleaseSmartLinkAnalytics(releaseId).then((result) => {
      if (!cancelled) {
        setStats(result.data);
        setError(
          result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [releaseId, attempt]);

  if (error) {
    return (
      <StudioPanel title={t('studio:releaseSmartLinkStats.smartLinkStats')}>
        <PageError
          title={t('studio:loadErrors.couldnTLoadSmartLinkStats')}
          description={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </StudioPanel>
    );
  }

  if (!stats) {
    return null;
  }

  const platforms = Object.entries(stats.clicksByPlatform).sort(
    ([, a], [, b]) => b - a,
  );
  const clickRate =
    stats.smartLinkViewCount > 0
      ? Math.round((stats.totalClicks / stats.smartLinkViewCount) * 100)
      : null;

  return (
    <StudioPanel
      title={t('studio:releaseSmartLinkStats.smartLinkStats')}
      description={t('studio:releaseSmartLinkStats.visitsToThisReleaseS')}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label={t('studio:releaseSmartLinkStats.views')}
          value={stats.smartLinkViewCount.toLocaleString(dateLocaleTag())}
          tone={STUDIO_METRIC_TONES.smartLinkViews}
          icon={<EyeIcon size={16} />}
        />
        <StatTile
          label={t('studio:releaseSmartLinkStats.clicks')}
          value={stats.totalClicks.toLocaleString(dateLocaleTag())}
          tone={STUDIO_METRIC_TONES.smartLinkClicks}
          icon={<ExternalLinkIcon size={16} />}
        />
        <StatTile
          label={t('studio:releaseSmartLinkStats.clickThrough')}
          value={clickRate === null ? '—' : `${clickRate}%`}
          tone={STUDIO_METRIC_TONES.clickThrough}
          icon={<PercentIcon size={16} />}
        />
      </div>
      {platforms.length > 0 ? (
        <ul
          className="mt-4 flex flex-col gap-1.5 text-sm"
          data-testid="smart-link-clicks"
        >
          {platforms.map(([platform, count]) => (
            <li
              key={platform}
              className="flex items-center justify-between gap-3"
            >
              <span>{dspServiceLabel(platform)}</span>
              <span className="tabular-nums">
                {count.toLocaleString(dateLocaleTag())}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </StudioPanel>
  );
}
