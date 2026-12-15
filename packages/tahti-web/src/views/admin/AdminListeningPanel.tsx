import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { FilterChips, ShareList } from '@tahti-player/ui';

import {
  fetchAdminListening,
  LISTEN_SURFACE_LABELS,
  type AdminListening,
  type AdminListeningRange,
} from '../../api/admin/admin-listening';
import { ListenerWorldMap } from '../../components/ListenerWorldMap';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { StatNumber } from '../../components/tahti/StatNumber';
import { dateLocaleTag, formatPercent } from '../../lib/locale';

const RANGES = [
  { id: '7', labelKey: 'library.days7' },
  { id: '30', labelKey: 'library.days30' },
  { id: 'all', labelKey: 'library.allTime' },
] as const;

/** Platform listening for the board, from listen sessions (Admin → Content),
 * with the same listener world map artists see for their own work. */
export function AdminListeningPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [range, setRange] = useState<AdminListeningRange>('30');
  const [data, setData] = useState<AdminListening | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    void fetchAdminListening(range).then((result) => {
      if (cancelled) {
        return;
      }
      setError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
      setData(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [range, attempt]);

  return (
    <StudioPanel
      title={t('admin:adminListeningPanel.listening')}
      description={t('admin:adminListeningPanel.howMuchPeopleListenOn')}
    >
      <div className="flex flex-col gap-4">
        <FilterChips
          items={RANGES.map((range) => ({
            id: range.id,
            label: t(range.labelKey),
          }))}
          selected={range}
          onChange={(id) => setRange(id as AdminListeningRange)}
          aria-label={t('admin:adminListeningPanel.listeningPeriod')}
        />
        {!data ? (
          <PageLoading label={t('admin:loading.loadingListening')} />
        ) : error ? (
          <PageError
            title={t('admin:loadErrors.couldNotLoadListening')}
            description={error}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : data.listens === 0 ? (
          <PageEmpty title={t('admin:empties.noListeningPeriod')} />
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  [t('admin:listenAdminStringsBatch37.listens'), data.listens],
                  [
                    t('admin:listenAdminStringsBatch37.minutesListened'),
                    data.minutes,
                  ],
                  [
                    t('admin:listenAdminStringsBatch37.signedInListeners'),
                    data.signedInListeners,
                  ],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="text-foreground-secondary text-xs tracking-wide uppercase">
                    {label}
                  </dt>
                  <dd>
                    <StatNumber className="mt-1 block text-2xl">
                      {value.toLocaleString(dateLocaleTag())}
                    </StatNumber>
                  </dd>
                </div>
              ))}
            </dl>
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">
                {t('admin:adminListeningPanel.whereListenersAre')}
              </h3>
              <ListenerWorldMap data={data.geo ?? []} />
            </section>
            <div className="grid gap-6 lg:grid-cols-2">
              <ShareList
                formatShare={formatPercent}
                title={t('admin:adminListeningPanel.listenedOn')}
                headingLevel={3}
                items={data.surfaces.map((item) => ({
                  id: item.name,
                  label: LISTEN_SURFACE_LABELS[item.name] ?? item.name,
                  share: item.share,
                }))}
              />
              <div>
                <h3 className="mb-2 text-sm font-semibold">
                  {t('admin:adminListeningPanel.topChannels')}
                </h3>
                <ol className="divide-border divide-y text-sm">
                  {data.topChannels.map((channel) => (
                    <li
                      key={channel.slug}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <Link
                        to="/channel/$slug"
                        params={{ slug: channel.slug }}
                        className="min-w-0 truncate hover:underline"
                      >
                        {channel.name}
                      </Link>
                      <span className="text-foreground-secondary shrink-0 text-xs">
                        {channel.minutes.toLocaleString(dateLocaleTag())} min ·{' '}
                        {channel.listens.toLocaleString(dateLocaleTag())}{' '}
                        listens
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </div>
    </StudioPanel>
  );
}
