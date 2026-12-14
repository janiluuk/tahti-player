import { SlidersHorizontalIcon } from 'lucide-react';
import { useMemo, useState, type FC } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, FilterBar, FilterChips } from '@tahti-player/ui';

import {
  isDirectoryArtistActive,
  type ChannelDirectoryItem,
} from '../api/types';
import { DirectoryArtistCardGrid } from './DirectoryArtistCardGrid';
import { PageEmpty, PageLoading } from './PageStates';

const ARTIST_TYPE_OPTIONS = [
  { id: 'dj', labelKey: 'settingsBody.artist.roleDj' },
  { id: 'producer', labelKey: 'settingsBody.artist.roleProducer' },
  { id: 'band', labelKey: 'settingsBody.artist.roleBand' },
  {
    id: 'radio-host',
    labelKey: 'discover:directoryArtistsBrowserBatch35.radioHost',
  },
] as const;

const GENRE_CHIP_LIMIT = 8;
const MORE_GENRES = '__more-genres';

type DirectoryArtistsBrowserProps = {
  artists: ChannelDirectoryItem[];
  loading?: boolean;
  liveIndicator?: 'text' | 'badge';
};

export const DirectoryArtistsBrowser: FC<DirectoryArtistsBrowserProps> = ({
  artists,
  loading = false,
  liveIndicator = 'badge',
}) => {
  const { t } = useTranslation(['web', 'discover']);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('all');
  const [artistType, setArtistType] = useState('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const channel of artists) {
      for (const genreName of channel.genres) {
        const key = genreName.trim();
        if (!key) {
          continue;
        }
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
      )
      .map(([name, count]) => ({ name, count }));
  }, [artists]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return artists
      .filter((channel) => {
        if (activeOnly && !isDirectoryArtistActive(channel)) {
          return false;
        }
        if (
          genre !== 'all' &&
          !channel.genres.some(
            (channelGenre) =>
              channelGenre.toLowerCase() === genre.toLowerCase(),
          )
        ) {
          return false;
        }
        if (artistType === 'radio-host' && !channel.hasActiveShows) {
          return false;
        }
        if (
          artistType !== 'all' &&
          artistType !== 'radio-host' &&
          !(channel.artistRoles ?? []).includes(artistType)
        ) {
          return false;
        }
        if (!normalizedQuery) {
          return true;
        }
        return (
          channel.displayName.toLowerCase().includes(normalizedQuery) ||
          channel.username.toLowerCase().includes(normalizedQuery) ||
          channel.genres.some((channelGenre) =>
            channelGenre.toLowerCase().includes(normalizedQuery),
          )
        );
      })
      .sort((left, right) => {
        const leftActive = isDirectoryArtistActive(left);
        const rightActive = isDirectoryArtistActive(right);
        if (leftActive !== rightActive) {
          return leftActive ? -1 : 1;
        }
        return left.displayName.localeCompare(right.displayName);
      });
  }, [artists, query, genre, artistType, activeOnly]);

  const [allGenres, setAllGenres] = useState(false);
  const chipItems = useMemo(() => {
    const shown = allGenres
      ? genres
      : genres.filter(
          (genreEntry, index) =>
            index < GENRE_CHIP_LIMIT || genreEntry.name === genre,
        );
    const hidden = genres.length - shown.length;
    return [
      {
        id: 'all',
        label: t('discover:directoryArtistsBrowserLabels.allLength', {
          length: artists.length,
        }),
      },
      ...shown.map((genreEntry) => ({
        id: genreEntry.name,
        label:
          genreEntry.count > 1
            ? `${genreEntry.name} (${genreEntry.count})`
            : genreEntry.name,
      })),
      ...(hidden > 0
        ? [
            {
              id: MORE_GENRES,
              label: t('discover:discover.moreGenres', { count: hidden }),
            },
          ]
        : allGenres && genres.length > GENRE_CHIP_LIMIT
          ? [{ id: MORE_GENRES, label: t('discover:discover.fewerGenres') }]
          : []),
    ];
  }, [genres, artists.length, allGenres, genre, t]);

  const artistTypeChipItems = useMemo(
    () => [
      {
        id: 'all',
        label: t('discover:directoryArtistsBrowserFields.allTypes'),
      },
      ...ARTIST_TYPE_OPTIONS.map((option) => ({
        id: option.id,
        label: `${t(option.labelKey)} (${
          option.id === 'radio-host'
            ? artists.filter((channel) => channel.hasActiveShows).length
            : artists.filter((channel) =>
                (channel.artistRoles ?? []).includes(option.id),
              ).length
        })`,
      })),
    ],
    [artists, t],
  );

  const activeFilterCount =
    (genre !== 'all' ? 1 : 0) + (artistType !== 'all' ? 1 : 0);

  if (loading) {
    return (
      <section
        className="flex flex-col gap-4"
        aria-label={t('discover:directoryArtistsBrowser.browseArtists')}
      >
        <PageLoading label={t('loading.loadingArtists')} />
      </section>
    );
  }

  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t('discover:directoryArtistsBrowser.browseArtists')}
    >
      <div className="border-border bg-background-secondary/40 flex flex-col gap-3 rounded-xl border p-3 sm:p-4">
        <FilterBar
          data-testid="directory-artists-search"
          searchValue={query}
          onSearchChange={setQuery}
          searchFieldLabel={t('discover:directoryArtistsBrowser.search')}
          searchPlaceholder={t(
            'discover:directoryArtistsBrowser.artistNameUsernameGenre',
          )}
        >
          <FilterChips
            aria-label={t('discover:directoryArtistsBrowser.directoryControls')}
            multiple
            items={[
              {
                id: 'active',
                label: t('discover:directoryArtistsBrowserBatch35.activeNow', {
                  n: artists.filter(isDirectoryArtistActive).length,
                }),
              },
              {
                id: 'filters',
                label:
                  activeFilterCount > 0
                    ? t(
                        'discover:directoryArtistsBrowserBatch35.filtersWithCount',
                        {
                          n: activeFilterCount,
                        },
                      )
                    : t('discover:directoryArtistsBrowserBatch35.filters'),
                icon: <SlidersHorizontalIcon size={14} aria-hidden />,
              },
            ]}
            selected={[
              ...(activeOnly ? ['active'] : []),
              ...(filtersExpanded ? ['filters'] : []),
            ]}
            onChange={(ids) => {
              setActiveOnly(ids.includes('active'));
              setFiltersExpanded(ids.includes('filters'));
            }}
          />
          {genres.length > 0 ? (
            <FilterChips
              aria-label={t('discover:directoryArtistsBrowser.genre')}
              items={chipItems}
              selected={genre}
              onChange={(id) =>
                id === MORE_GENRES
                  ? setAllGenres((current) => !current)
                  : setGenre(id)
              }
            />
          ) : null}
        </FilterBar>

        {filtersExpanded ? (
          <div className="border-border flex flex-col gap-3 border-t pt-3">
            <div>
              <p className="text-foreground-secondary mb-1.5 text-xs font-semibold tracking-wide uppercase">
                {t('discover:directoryArtistsBrowser.artistType')}
              </p>
              <FilterChips
                aria-label={t('discover:directoryArtistsBrowser.artistType')}
                items={artistTypeChipItems}
                selected={artistType}
                onChange={setArtistType}
              />
            </div>
          </div>
        ) : null}

        <p className="text-foreground-secondary text-xs">
          {t('discover:directoryArtistsBrowserBatch35.showing', {
            shown: filtered.length,
            total: artists.length,
          })}
        </p>
      </div>

      {filtered.length === 0 ? (
        <PageEmpty
          title={t('empties.noArtistsMatch')}
          description={`${query ? `“${query}”` : t('discover:directoryArtistsBrowserBatch35.tryAnotherFilter')}${genre !== 'all' ? t('discover:directoryArtistsBrowserBatch35.inGenre', { genre }) : ''}.`}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setQuery('');
                setGenre('all');
                setArtistType('all');
                setActiveOnly(false);
              }}
            >
              {t('discover:directoryArtistsBrowser.clearFilters')}
            </Button>
          }
        />
      ) : (
        <DirectoryArtistCardGrid
          artists={filtered}
          liveIndicator={liveIndicator}
        />
      )}
    </section>
  );
};
