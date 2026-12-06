import { useNavigate } from '@tanstack/react-router';
import { AudioLinesIcon, DownloadIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  SegmentedControl,
  StatTile,
  TopList,
  type SegmentedControlOption,
} from '@tahti-player/ui';

import type { StudioReleaseTrack } from '../../../api/studio-types';
import {
  fetchTrackInsights,
  type InsightsPeriod,
  type TrackInsights,
} from '../../../api/track-insights';
import { ListenerWorldMap } from '../../../components/ListenerWorldMap';
import { PageEmpty, PageLoading } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { dateLocaleTag } from '../../../lib/locale';
import { formatPlayCount } from '../../../lib/topListEntries';
import { STUDIO_METRIC_TONES } from '../stats/metricTones';

function periodOptions(
  t: TFunction<['web', 'studio']>,
): SegmentedControlOption<InsightsPeriod>[] {
  return [
    { id: '7d', label: '7d' },
    { id: '30d', label: '30d' },
    { id: 'all', label: t('library.allTime') },
  ];
}

type TrackStats = { track: StudioReleaseTrack; insights: TrackInsights | null };

/** Release-wide totals built from each track's own insights; the API has
 * no release-level stats query, and a release has few tracks. */
export function ReleaseStatsPanel({
  releaseId,
  tracks,
}: {
  releaseId: string;
  tracks: StudioReleaseTrack[];
}) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [period, setPeriod] = useState<InsightsPeriod>('30d');
  const [stats, setStats] = useState<TrackStats[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStats(null);
    void Promise.all(
      tracks.map(async (track) => ({
        track,
        insights: (await fetchTrackInsights('release-tracks', track.id, period))
          .data,
      })),
    ).then((result) => {
      if (!cancelled) {
        setStats(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tracks, period]);

  const totals = useMemo(() => {
    const countries = new Map<
      string,
      { countryCode: string; displayName: string; count: number }
    >();
    let plays = 0;
    let downloads = 0;
    for (const { insights } of stats ?? []) {
      if (!insights) {
        continue;
      }
      plays += insights.totalPlays;
      downloads += insights.totalDownloads;
      for (const country of insights.countries) {
        const entry = countries.get(country.countryCode);
        countries.set(country.countryCode, {
          ...country,
          count: (entry?.count ?? 0) + country.count,
        });
      }
    }
    return { plays, downloads, countries: [...countries.values()] };
  }, [stats]);

  const ranked = useMemo(
    () =>
      [...(stats ?? [])].sort(
        (a, b) => (b.insights?.totalPlays ?? 0) - (a.insights?.totalPlays ?? 0),
      ),
    [stats],
  );

  if (tracks.length === 0) {
    return (
      <PageEmpty
        title={t('studio:empties.noTracksYet')}
        description={t('studio:empties.addTracksToThisReleaseTo')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <SegmentedControl
          aria-label={t('studio:releaseStatsPanel.period')}
          options={periodOptions(t)}
          value={period}
          onChange={setPeriod}
        />
      </div>

      {stats === null ? (
        <PageLoading label={t('loading.loading')} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile
              label={t('studio:releaseStatsPanel.plays')}
              value={totals.plays.toLocaleString(dateLocaleTag())}
              tone={STUDIO_METRIC_TONES.plays}
              icon={<AudioLinesIcon size={16} />}
            />
            <StatTile
              label={t('studio:releaseStatsPanel.downloads')}
              value={totals.downloads.toLocaleString(dateLocaleTag())}
              tone={STUDIO_METRIC_TONES.downloads}
              icon={<DownloadIcon size={16} />}
            />
          </div>

          <StudioPanel>
            <TopList
              title={t('studio:releaseStatsPanel.tracksByPlays')}
              formatValue={formatPlayCount}
              entries={ranked.map(({ track, insights }) => ({
                id: track.id,
                label: track.title,
                sublabel: insights
                  ? t('studio:releaseStatsPanelBatch32.downloads', {
                      count: insights.totalDownloads,
                      formatted:
                        insights.totalDownloads.toLocaleString(dateLocaleTag()),
                    })
                  : t('studio:releaseStatsPanelBatch32.noStatsYet'),
                value: insights?.totalPlays ?? 0,
                onClick: () => {
                  void navigate({
                    to: '/studio/insights/$kind/$id',
                    params: { kind: 'release-tracks', id: track.id },
                    search: { release: releaseId },
                  });
                },
              }))}
            />
          </StudioPanel>

          <StudioPanel title={t('studio:releaseStatsPanel.listenerMap')}>
            <p className="text-foreground-secondary mb-4 text-sm">
              {t('studio:releaseStatsPanel.anonymizedCountriesForThisRelease')}
            </p>
            <ListenerWorldMap
              data={totals.countries}
              countLabel={t('studio:releaseStatsPanelBatch32.playsCountLabel')}
            />
          </StudioPanel>
        </>
      )}
    </div>
  );
}
