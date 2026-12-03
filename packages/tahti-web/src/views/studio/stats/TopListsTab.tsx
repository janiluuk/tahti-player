import { useNavigate } from '@tanstack/react-router';

import { useTranslation } from '@tahti-player/i18n';
import { FilterChips, TopList } from '@tahti-player/ui';

import type {
  StatsTopListDimension,
  StatsTopListSort,
} from '../../../api/studio-extras';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { countryFlagAndName } from '../../../lib/countries';
import { dateLocaleTag } from '../../../lib/locale';
import {
  formatListenCount,
  formatPlayCount,
  rankingBucketTitle,
} from '../../../lib/topListEntries';
import type { StatsData } from './useStatsData';

export function TopListsTab({ state }: { state: StatsData }) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const {
    topLists,
    topListDimension,
    setTopListDimension,
    topListSort,
    setTopListSort,
    tracks,
    countries,
    topRangeLabel,
  } = state;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <StudioPanel
        title={t('studio:topListsTab.contentRankings')}
        className="lg:col-span-2"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <FilterChips
            items={[
              { id: 'type', label: t('studio:topListsTabMore.byType') },
              { id: 'genre', label: t('studio:topListsTabMore.byGenre') },
            ]}
            selected={topListDimension}
            onChange={(id) => setTopListDimension(id as StatsTopListDimension)}
            aria-label={t('studio:topListsTab.topListGrouping')}
          />
          <FilterChips
            items={[
              { id: 'desc', label: t('studio:topListsTabMore.mostListened') },
              { id: 'asc', label: t('studio:topListsTabMore.leastListened') },
            ]}
            selected={topListSort}
            onChange={(id) => setTopListSort(id as StatsTopListSort)}
            aria-label={t('studio:topListsTab.topListOrder')}
          />
        </div>
        {topLists.length === 0 ? (
          <PageEmpty title={t('studio:studioStatsTop.noListens')} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {topLists.map((bucket) => (
              <TopList
                key={bucket.bucket}
                title={rankingBucketTitle(bucket.bucket)}
                formatValue={formatListenCount}
                entries={bucket.entries.map((entry) => ({
                  id: entry.soundId,
                  label: entry.title,
                  sublabel: entry.genre ?? entry.contentType,
                  value: entry.listens,
                  onClick: () => {
                    void navigate({
                      to: '/studio/sounds/$id',
                      params: { id: entry.soundId },
                      search: { tab: 'insights' },
                    });
                  },
                }))}
              />
            ))}
          </div>
        )}
      </StudioPanel>
      <StudioPanel>
        {tracks.length === 0 ? (
          <PageEmpty title={t('studio:studioStatsTop.noTrackStats')} />
        ) : (
          <TopList
            title={t('studio:topListsTabLabels.topTracksToprangelabel', {
              topRangeLabel,
            })}
            formatValue={formatPlayCount}
            entries={tracks.map((track) => ({
              id: track.soundId,
              label: track.title,
              value: track.plays,
              onClick: () => {
                void navigate({
                  to: '/studio/sounds/$id',
                  params: { id: track.soundId },
                  search: { tab: 'insights' },
                });
              },
            }))}
          />
        )}
      </StudioPanel>

      <StudioPanel>
        {countries.length === 0 ? (
          <PageEmpty title={t('studio:studioStatsTop.noCountryData')} />
        ) : (
          <TopList
            title={t('studio:topListsTabLabels.topCountriesToprangelabel', {
              topRangeLabel,
            })}
            formatValue={(value) => value.toLocaleString(dateLocaleTag())}
            entries={countries.map((country) => ({
              id: country.country,
              label: countryFlagAndName(country.country),
              value: country.count,
            }))}
          />
        )}
      </StudioPanel>
    </div>
  );
}
