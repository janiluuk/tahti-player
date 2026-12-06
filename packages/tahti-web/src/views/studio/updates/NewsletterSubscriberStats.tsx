import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { StatTile } from '@tahti-player/ui';

import {
  fetchNewsletterSubscriberStats,
  type NewsletterSubscriberStats as Stats,
} from '../../../api/studio-extras';
import { PageError } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { studioT } from '../../../lib/webT';

export function NewsletterSubscriberStats() {
  const { t } = useTranslation(['web', 'studio']);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetchNewsletterSubscriberStats().then((result) => {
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
  }, [attempt]);

  if (error) {
    return (
      <StudioPanel title={t('studio:newsletterSubscriberStats.subscribers')}>
        <PageError
          title={t('studio:loadErrors.couldnTLoadSubscriberStats')}
          description={error}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </StudioPanel>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <StudioPanel title={t('studio:newsletterSubscriberStats.subscribers')}>
      <div
        className="grid gap-3 sm:grid-cols-3"
        data-testid="newsletter-subscriber-stats"
      >
        <StatTile
          value={stats.confirmed}
          label={t('studio:newsletterSubscriberStats.confirmed')}
          sublabel={
            stats.total > stats.confirmed
              ? studioT()('studio:statsCounts30j.unconfirmed', {
                  count: stats.total - stats.confirmed,
                })
              : undefined
          }
        />
        <StatTile
          value={stats.newLast30Days}
          label={t('studio:newsletterSubscriberStats.newIn30Days')}
        />
        <StatTile
          value={stats.fanSubscriberCount}
          label={t('studio:newsletterSubscriberStats.fansOnly')}
          sublabel={t('studio:newsletterSubscriberStats.getFanOnlySends')}
        />
      </div>
    </StudioPanel>
  );
}
