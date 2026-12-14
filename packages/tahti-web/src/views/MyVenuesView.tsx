import { Link } from '@tanstack/react-router';
import { MapPinIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Box,
  Button,
  ButtonLink,
  EditIconButton,
  FilterBar,
  MediaArtwork,
  ViewShell,
} from '@tahti-player/ui';

import { fetchMyVenues, type MyVenue } from '../api/venues-manage';
import { PageBackLink } from '../components/PageBackLink';
import { PageEmpty, PageError, PageLoading } from '../components/PageStates';
import { VenueDetailsForm } from '../components/venues/VenueDetailsForm';
import { VenueShowsSection } from '../components/venues/VenueShowsSection';
import { useAuthStore } from '../stores/authStore';

function VenueCard({
  venue,
  onChanged,
}: {
  venue: MyVenue;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const verified = Boolean(venue.verifiedAt);
  const [editing, setEditing] = useState(false);
  return (
    <Box
      variant="tertiary"
      className="flex flex-col gap-3 overflow-hidden p-0"
      data-testid="my-venue-card"
    >
      <div className="relative aspect-[16/7] w-full">
        <MediaArtwork
          src={venue.photos[0] ?? null}
          alt=""
          seed={venue.slug}
          size="fill"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 text-lg font-bold break-words">
            {venue.name}
          </h2>
          <Badge variant="pill" color={verified ? 'green' : 'yellow'}>
            {verified
              ? t('discover:myVenuesViewStates.verified')
              : t('discover:myVenuesViewStates.waitingForBoardVerification')}
          </Badge>
        </div>
        <p className="text-foreground-secondary flex items-center gap-1.5 text-sm">
          <MapPinIcon size={14} aria-hidden />
          {venue.address}, {venue.city}
        </p>
        {verified ? null : (
          <p className="text-foreground-secondary text-xs">
            {t('discover:myVenuesView.itAppearsInTheVenue')}
          </p>
        )}
        {editing ? (
          <VenueDetailsForm
            venue={venue}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              onChanged();
            }}
          />
        ) : null}
        <VenueShowsSection
          venue={venue}
          onChanged={onChanged}
          actions={
            <>
              {editing ? null : (
                <EditIconButton
                  label={t('discover:myVenuesViewLabels.editName', {
                    name: venue.name,
                  })}
                  onClick={() => setEditing(true)}
                />
              )}
              {verified ? (
                <ButtonLink
                  to="/v/$slug"
                  params={{ slug: venue.slug }}
                  size="sm"
                  variant="text"
                >
                  {t('discover:myVenuesView.publicPage')}
                </ButtonLink>
              ) : null}
            </>
          }
        />
      </div>
    </Box>
  );
}

/** Venues the signed-in user registered (GET /api/me/venues). */
export function MyVenuesView() {
  const { t } = useTranslation(['web', 'discover']);
  const user = useAuthStore((s) => s.user);
  const [venues, setVenues] = useState<MyVenue[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const result = await fetchMyVenues();
    setVenues(result.data);
    setFailed(
      Boolean(result.meta.reason) && result.meta.reason !== 'VITE_FORCE_MOCK',
    );
  }, []);

  const filtered = useMemo(() => {
    if (!venues) {
      return [];
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return venues;
    }
    return venues.filter((venue) =>
      [venue.name, venue.city, venue.address, venue.slug].some((text) =>
        text?.toLowerCase().includes(needle),
      ),
    );
  }, [venues, query]);

  useEffect(() => {
    if (user) {
      void load();
    }
  }, [user, load]);

  const registerLink = (
    <ButtonLink to="/venues/register" size="sm" className="w-fit">
      {t('discover:myVenuesView.registerAVenue')}
    </ButtonLink>
  );

  return (
    <ViewShell
      title={t('discover:myVenuesView.myVenues')}
      classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
    >
      <PageBackLink
        to="/discover"
        search={{ tab: 'venues' }}
        label={t('discover:myVenuesView.allVenues')}
      />
      {!user ? (
        <PageEmpty
          title={t('empties.signInToManageYourVenues')}
          action={
            <Link
              to="/login"
              className="text-sm font-medium underline-offset-2 hover:underline"
            >
              {t('discover:myVenuesView.logIn')}
            </Link>
          }
        />
      ) : venues === null ? (
        <PageLoading label={t('loading.loadingYourVenues')} />
      ) : failed ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourVenues')}
          onRetry={() => {
            setVenues(null);
            void load();
          }}
        />
      ) : venues.length === 0 ? (
        <PageEmpty
          title={t('empties.noVenuesYet')}
          description={t('empties.registerAVenueToListIt')}
          action={registerLink}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <FilterBar
              className="max-w-md min-w-0 flex-1"
              searchValue={query}
              onSearchChange={setQuery}
              searchPlaceholder={t('discover:myVenuesView.searchVenues')}
              searchLabel={t('discover:myVenuesView.searchVenues2')}
            />
            {registerLink}
          </div>
          {filtered.length === 0 ? (
            <PageEmpty
              title={t('discover:myVenuesViewBatch33.noMatch', {
                query: query.trim(),
              })}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setQuery('')}
                >
                  {t('discover:myVenuesView.clearSearch')}
                </Button>
              }
            />
          ) : (
            <div
              className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3"
              data-testid="my-venues-grid"
            >
              {filtered.map((venue) => (
                <VenueCard
                  key={venue.id}
                  venue={venue}
                  onChanged={() => void load()}
                />
              ))}
            </div>
          )}
        </>
      )}
    </ViewShell>
  );
}
