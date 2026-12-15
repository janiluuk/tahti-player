import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  ButtonLink,
  Card,
  CardGrid,
  Input,
  MediaArtwork,
} from '@tahti-player/ui';

import { fetchVenues } from '../api/client';
import type { VenueDirectoryItem } from '../api/types';
import { countryFlagAndName } from '../lib/countries';
import { DIRECTORY_CARD_GRID } from '../lib/directoryCardGrid';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from './PageStates';

export type VenuesDirectoryProps = {
  /** Storybook / tests: skip fetch and render this state immediately. */
  demo?: {
    venues: VenueDirectoryItem[];
    loadError?: string | null;
  };
};

export function VenuesDirectory({ demo }: VenuesDirectoryProps = {}) {
  const { t } = useTranslation(['web', 'discover']);
  const navigate = useNavigate();
  const [venues, setVenues] = useState<VenueDirectoryItem[]>(
    demo?.venues ?? [],
  );
  const [loading, setLoading] = useState(!demo);
  const [loadError, setLoadError] = useState<string | null>(
    demo?.loadError ?? null,
  );
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (demo) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    void fetchVenues().then((res) => {
      if (cancelled) {
        return;
      }
      setVenues(res.data);
      setLoadError(
        res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt, demo]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return venues;
    }
    return venues.filter((venue) => {
      const haystack = [venue.name, venue.city, venue.countryCode, venue.slug]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [query, venues]);

  if (loading) {
    return <PageLoading label={t('loading.loadingVenues')} />;
  }

  if (loadError && venues.length === 0) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadVenues')}
        description={loadError}
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  }

  if (venues.length === 0) {
    return (
      <PageEmpty
        title={t('empties.noVerifiedVenues')}
        description={t('empties.noVerifiedVenuesAreAvailableRight')}
        action={
          <ButtonLink to="/venues/register" size="sm">
            {t('discover:discover.registerVenue')}
          </ButtonLink>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {loadError ? (
        <PageErrorBanner
          title={t('loadErrors.couldNotRefreshVenues')}
          description={loadError}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : null}
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('listen.filterPlaceholder')}
        aria-label={t('listen.filterPlaceholder')}
        data-testid="venues-directory-filter"
      />
      {filtered.length === 0 ? (
        <PageEmpty
          title={t('listen.nothingFound')}
          description={t('empties.noVerifiedVenuesAreAvailableRight')}
        />
      ) : null}
      <CardGrid className={DIRECTORY_CARD_GRID} data-testid="venues-directory">
        {filtered.map((venue) => {
          const photo = venue.photos?.[1] ?? venue.photos?.[0];
          const place = [
            venue.city,
            countryFlagAndName(venue.countryCode) || null,
          ]
            .filter(Boolean)
            .join(', ');
          const capacity =
            venue.capacity != null
              ? t('discover:discover.venueCapacity', {
                  capacity: venue.capacity,
                })
              : null;
          return (
            <Card
              key={venue.id}
              surface="neutral"
              image={
                <MediaArtwork
                  size="fill"
                  src={photo}
                  renditionWidth={640}
                  alt=""
                  seed={venue.slug}
                  onArtworkClick={() =>
                    void navigate({
                      to: '/v/$slug',
                      params: { slug: venue.slug },
                    })
                  }
                />
              }
              title={
                <Link
                  to="/v/$slug"
                  params={{ slug: venue.slug }}
                  className="hover:underline"
                >
                  {venue.name}
                </Link>
              }
              subtitle={
                place || capacity ? (
                  <>
                    {place ? (
                      <span className="block truncate">{place}</span>
                    ) : null}
                    {capacity ? (
                      <span className="block truncate">{capacity}</span>
                    ) : null}
                  </>
                ) : null
              }
            />
          );
        })}
      </CardGrid>
    </div>
  );
}
