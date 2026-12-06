import { Link } from '@tanstack/react-router';
import { ExternalLinkIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  ButtonLink,
  FilterChips,
  MediaArtwork,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import { fetchStudioReleases } from '../../api/studio';
import type { StudioRelease } from '../../api/studio-types';
import { LibraryFilteredEmpty } from '../../components/library/LibraryFilteredEmpty';
import { LibraryItemRow } from '../../components/library/LibraryItemRow';
import { LibrarySectionToolbar } from '../../components/library/LibrarySectionToolbar';
import { LibrarySortSelect } from '../../components/library/LibrarySortSelect';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { sortLibraryItems, type LibrarySort } from '../../lib/librarySort';
import { dateLocaleTag } from '../../lib/locale';
import { releaseStateLabel, releaseTypeLabel } from '../../lib/releaseLabels';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

const DSP_LABELS: Record<string, string> = {
  apple: 'Apple Music',
  appleMusic: 'Apple Music',
  bandcamp: 'Bandcamp',
  deezer: 'Deezer',
  mixcloud: 'Mixcloud',
  soundcloud: 'SoundCloud',
  spotify: 'Spotify',
  tidal: 'Tidal',
  youtube: 'YouTube',
  youtubeMusic: 'YouTube Music',
};

function targetLabel(provider: string): string {
  return DSP_LABELS[provider] ?? provider.replace(/[-_]/g, ' ');
}

function releaseTargets(release: StudioRelease): Array<[string, string]> {
  return Object.entries(release.smartLinkTargets ?? {}).filter(([, url]) =>
    Boolean(url),
  );
}

export function StudioSmartLinksView() {
  const { t } = useTranslation(['web', 'studio']);
  const snapshot = useSnapshotFetch<StudioRelease[]>(
    'library-smart-links',
    async () => apiResult(await fetchStudioReleases()).releases,
  );
  const releases = snapshot.data ?? [];
  const { loading, error: loadError, retry } = snapshot;
  const [query, setQuery] = useState('');
  const [dspFilter, setDspFilter] = useState<string>('ALL');
  const [sort, setSort] = useState<LibrarySort>('newest');

  const dspChips = useMemo(() => {
    const ids = new Set<string>();
    for (const release of releases) {
      for (const [provider] of releaseTargets(release)) {
        ids.add(provider);
      }
    }
    return [
      { id: 'ALL', label: 'All' },
      ...[...ids]
        .sort((a, b) => targetLabel(a).localeCompare(targetLabel(b)))
        .map((id) => ({ id, label: targetLabel(id) })),
    ];
  }, [releases]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = releases.filter((release) => {
      if (
        dspFilter !== 'ALL' &&
        !releaseTargets(release).some(([provider]) => provider === dspFilter)
      ) {
        return false;
      }
      return !needle || release.title.toLowerCase().includes(needle);
    });
    return sortLibraryItems(
      matching,
      sort,
      (release) => release.title,
      (release) => release.releaseDate,
    );
  }, [releases, query, dspFilter, sort]);

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:library.tabSmartLinks')}
          classes={{ root: 'px-0 pt-0' }}
          actions={
            <ButtonLink to="/studio/releases" size="sm">
              {t('studio:librarySmartLinksView.newRelease')}
            </ButtonLink>
          }
        >
          <StudioPanel>
            {loading ? (
              <PageLoading label={t('studio:loading.loadingSmartlinks')} />
            ) : loadError && releases.length === 0 ? (
              <PageError
                title={t('studio:loadErrors.couldNotLoadYourSmartlinks')}
                description={loadError}
                onRetry={() => {
                  retry();
                }}
              />
            ) : releases.length === 0 ? (
              <PageEmpty
                title={t('empties.noReleasesYet')}
                description={t('studio:empties.createAReleaseToGetIts')}
                action={
                  <ButtonLink
                    to="/studio/releases"
                    size="sm"
                    variant="secondary"
                  >
                    {t('studio:librarySmartLinksView.createRelease')}
                  </ButtonLink>
                }
              />
            ) : (
              <>
                <LibrarySectionToolbar
                  className="mb-4"
                  query={query}
                  onQueryChange={setQuery}
                  searchPlaceholder={t(
                    'studio:studioStringsBatch37.searchSmartlinksPlaceholder',
                  )}
                  searchLabel={t(
                    'studio:studioStringsBatch37.searchSmartlinks',
                  )}
                >
                  {dspChips.length > 2 ? (
                    <FilterChips
                      items={dspChips}
                      selected={dspFilter}
                      onChange={setDspFilter}
                      aria-label={t(
                        'studio:librarySmartLinksView.filterSmartlinksByPlatform',
                      )}
                    />
                  ) : null}
                  {releases.length > 1 ? (
                    <LibrarySortSelect
                      value={sort}
                      onChange={setSort}
                      label={t('studio:librarySmartLinksView.sortSmartlinks')}
                    />
                  ) : null}
                </LibrarySectionToolbar>
                {filtered.length === 0 ? (
                  <LibraryFilteredEmpty
                    noun="smartlinks"
                    query={query}
                    filtered={dspFilter !== 'ALL'}
                    onClear={() => {
                      setQuery('');
                      setDspFilter('ALL');
                    }}
                  />
                ) : (
                  <ul className="divide-border divide-y">
                    {filtered.map((release) => {
                      const targets = releaseTargets(release);
                      return (
                        <li key={release.id}>
                          <LibraryItemRow
                            artwork={
                              <MediaArtwork
                                size="thumb"
                                src={release.artworkUrl}
                                alt=""
                                seed={release.id}
                                className="border-border rounded-md border"
                              />
                            }
                            title={
                              <Link
                                to="/studio/releases/$id"
                                params={{ id: release.id }}
                                className="font-medium hover:underline"
                              >
                                {release.title}
                              </Link>
                            }
                            subtitle={
                              <>
                                {releaseTypeLabel(release.type, t)} ·{' '}
                                {releaseStateLabel(release.state, t)}
                                {typeof release._count?.tracks === 'number'
                                  ? ` · ${t('studio:librarySmartLinksView.trackCount', { count: release._count.tracks })}`
                                  : ''}
                              </>
                            }
                            meta={
                              <>
                                {targets.length > 0
                                  ? t('studio:librarySmartLinksView.dspLinks', {
                                      count: targets.length,
                                      names: targets
                                        .map(([provider]) =>
                                          targetLabel(provider),
                                        )
                                        .join(', '),
                                    })
                                  : t(
                                      'studio:librarySmartLinksView.noDspLinks',
                                    )}
                                {typeof release.smartLinkViewCount === 'number'
                                  ? ` · ${t(
                                      'studio:librarySmartLinksView.viewCount',
                                      {
                                        count: release.smartLinkViewCount,
                                        views:
                                          release.smartLinkViewCount.toLocaleString(
                                            dateLocaleTag(),
                                          ),
                                      },
                                    )}`
                                  : ''}
                              </>
                            }
                            actions={
                              <>
                                <ButtonLink
                                  to="/studio/releases/$id"
                                  params={{ id: release.id }}
                                  size="sm"
                                  variant="secondary"
                                >
                                  {t('studio:librarySmartLinksView.manage')}
                                </ButtonLink>
                                <Tooltip
                                  content={t(
                                    'studio:librarySmartLinksView.openSmartlink',
                                  )}
                                  side="top"
                                >
                                  <ButtonLink
                                    to="/r/$slug"
                                    params={{ slug: release.smartLinkSlug }}
                                    size="sm"
                                    variant="text"
                                    aria-label={t(
                                      'studio:librarySmartLinksViewLabels.openSmartlinkForTitle',
                                      { title: release.title },
                                    )}
                                  >
                                    <ExternalLinkIcon size={15} aria-hidden />
                                  </ButtonLink>
                                </Tooltip>
                              </>
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </StudioPanel>
        </ViewShell>
      </div>
    </StudioGate>
  );
}
