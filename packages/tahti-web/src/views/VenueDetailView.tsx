import { Link } from '@tanstack/react-router';
import { CalendarPlusIcon, MapPinIcon, UsersIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  ButtonAnchor,
  CopyButton,
  ExternalLink,
} from '@tahti-player/ui';

import { fetchVenueProfile, venueCalendarFeedUrl } from '../api/client';
import type { VenueProfile, VenueUpcomingBroadcast } from '../api/types';
import {
  fetchUpcomingEvents,
  type UpcomingEvent,
} from '../api/upcoming-events';
import {
  EntitySocialHeader,
  type EntitySocialStat,
} from '../components/EntitySocialHeader';
import { PageBackLink } from '../components/PageBackLink';
import { PageFrame } from '../components/PageHeader';
import { PageEmpty, PageError, PageLoading } from '../components/PageStates';
import { VenueRecordings } from '../components/VenueRecordings';
import { countryFlagAndName } from '../lib/countries';
import { eventDescriptionBlocks } from '../lib/eventDescription';
import { formatScheduleWindow } from '../lib/scheduleTime';
import { syncDocumentMetadata } from '../lib/seo';

const VENUE_REFRESH_MS = 5 * 60 * 1000;

function matchesVenue(event: UpcomingEvent, venue: VenueProfile): boolean {
  if (event.venue?.slug && event.venue.slug === venue.slug) {
    return true;
  }
  if (event.venue?.id && event.venue.id === venue.id) {
    return true;
  }
  const venueName = venue.name.trim().toLowerCase();
  if (!venueName) {
    return false;
  }
  return event.place.trim().toLowerCase() === venueName;
}

function FormattedDescription({
  text,
  className = 'space-y-2.5 text-sm leading-relaxed',
}: {
  text: string;
  className?: string;
}) {
  const { paragraphs, credit } = eventDescriptionBlocks(text);
  if (paragraphs.length === 0) {
    return null;
  }
  return (
    <div className={className} data-testid="venue-description">
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
      {credit ? (
        <p className="text-foreground-secondary text-xs">{credit}</p>
      ) : null}
    </div>
  );
}

export function VenueDetailView({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'discover']);
  const [venue, setVenue] = useState<VenueProfile | null | undefined>(
    undefined,
  );
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setVenue(undefined);
    setEvents([]);
    setLoadError(null);

    const load = (silent: boolean) => {
      void Promise.all([
        fetchVenueProfile(slug),
        fetchUpcomingEvents(60).catch(() => ({
          data: [] as UpcomingEvent[],
          meta: { source: 'api' as const },
        })),
      ])
        .then(([res, upcomingRes]) => {
          if (cancelled) {
            return;
          }
          const found = res.data;
          setVenue(found);
          setLoadError(
            res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
          );
          if (found) {
            setEvents(
              upcomingRes.data.filter((event) => matchesVenue(event, found)),
            );
            if (!silent) {
              const place = [found.city, found.countryCode]
                .filter(Boolean)
                .join(', ');
              syncDocumentMetadata(window.location.pathname, {
                title: i18n.t('web:seo.onTahti', { name: found.name }),
                description:
                  found.description ??
                  i18n.t('web:seo.venueDescription', {
                    name: place ? `${found.name} — ${place}` : found.name,
                  }),
              });
            }
          } else {
            setEvents([]);
          }
        })
        .catch((err) => {
          if (!cancelled && !silent) {
            setVenue(null);
            setEvents([]);
            setLoadError(
              err instanceof Error
                ? err.message
                : i18n.t('discover:venueDetailViewBatch33.loadError'),
            );
          }
        });
    };

    load(false);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        load(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        load(true);
      }
    }, VENUE_REFRESH_MS);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(timer);
    };
  }, [slug, attempt]);

  const backLink = (
    <PageBackLink
      to="/discover"
      search={{ tab: 'venues' }}
      label={t('discover:venueDetailView.allVenues')}
    />
  );

  if (venue === undefined) {
    return (
      <PageFrame maxWidth="3xl">
        {backLink}
        <PageLoading label={t('loading.loadingVenue')} />
      </PageFrame>
    );
  }

  if (venue === null && loadError) {
    return (
      <PageFrame maxWidth="3xl">
        {backLink}
        <PageError
          title={t('loadErrors.couldNotLoadThisVenue')}
          description={loadError}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </PageFrame>
    );
  }

  if (venue === null) {
    return (
      <PageFrame maxWidth="3xl">
        {backLink}
        <PageEmpty
          headingLevel={1}
          icon="alert"
          title={t('empties.venueNotFound')}
          description={t(
            'discover:venueDetailViewLabels.noVerifiedVenueMatchesSlug',
            {
              slug,
            },
          )}
          action={
            <Link
              to="/discover"
              search={{ tab: 'venues' }}
              className="text-sm font-medium underline-offset-2 hover:underline"
            >
              {t('discover:venueDetailView.browseVenues')}
            </Link>
          }
        />
      </PageFrame>
    );
  }

  const placeLabel = [venue.city, countryFlagAndName(venue.countryCode) || null]
    .filter(Boolean)
    .join(', ');

  const headerStats: EntitySocialStat[] =
    venue.capacity != null && venue.capacity > 0
      ? [
          {
            key: 'capacity',
            label: t('discover:venueDetailViewFields.capacity'),
            value: venue.capacity,
            icon: UsersIcon,
          },
        ]
      : [];

  const thumb = venue.photos?.[0] ?? null;
  const backdrop = venue.photos?.[1] ?? venue.photos?.[0] ?? null;

  return (
    <PageFrame maxWidth="3xl">
      {backLink}
      <EntitySocialHeader
        compactOnPhone
        title={venue.name}
        imageUrl={thumb}
        location={placeLabel || null}
        description={
          venue.description ? (
            <FormattedDescription text={venue.description} />
          ) : (
            <p className="text-foreground-secondary">
              {t('discover:venueDetailView.thisVenueHasnAposT')}
            </p>
          )
        }
        backdropUrl={backdrop}
        visualizerPreset="WATER_RIPPLE"
        artworkUrlForVisualizer={thumb}
        stats={headerStats}
        data-testid="venue-social-header"
      >
        {venue.externalLinks?.website ? (
          <ExternalLink
            href={venue.externalLinks.website}
            className="text-sm font-medium"
          >
            {t('discover:venueDetailView.venueWebsite')}
          </ExternalLink>
        ) : null}
      </EntitySocialHeader>
      {venue.address ? (
        <p className="text-foreground-secondary flex items-center gap-1.5 text-sm">
          <MapPinIcon size={14} aria-hidden />
          {venue.address}
        </p>
      ) : null}
      <VenueUpcomingShows
        slug={venue.slug}
        broadcasts={venue.broadcasts}
        events={events}
      />
      <VenueRecordings recordings={venue.recordings} />
    </PageFrame>
  );
}

function formatShowTime(show: VenueUpcomingBroadcast): string {
  return formatScheduleWindow(show.startAt, show.endAt, ' ');
}

function VenueUpcomingShows({
  slug,
  broadcasts,
  events,
}: {
  slug: string;
  broadcasts: VenueUpcomingBroadcast[];
  events: UpcomingEvent[];
}) {
  const { t } = useTranslation(['web', 'discover']);
  const feedUrl = venueCalendarFeedUrl(slug);
  const totalCount = broadcasts.length + events.length;
  return (
    <section
      aria-labelledby="venue-upcoming-title"
      className="border-border rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="venue-upcoming-title"
          className="font-display text-lg font-bold"
        >
          {t('discover:venueDetailView.upcomingShows')}
        </h2>
        <div className="flex items-center gap-1.5">
          <ButtonAnchor href={feedUrl} size="sm" variant="secondary" download>
            <CalendarPlusIcon size={14} aria-hidden className="mr-1.5" />
            {t('discover:venueDetailView.addToCalendar')}
          </ButtonAnchor>
          <CopyButton
            text={feedUrl}
            aria-label={t('discover:venueDetailView.copyCalendarFeedLink')}
            toastMessage={t('discover:venueDetailViewBatch33.feedCopied')}
          />
        </div>
      </div>
      {totalCount === 0 ? (
        <PageEmpty title={t('empties.noVenueShows')} />
      ) : (
        <ul className="divide-border mt-2 divide-y">
          {broadcasts.map((show) => (
            <li key={show.id} className="flex flex-col gap-1 py-2.5 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <time dateTime={show.startAt} className="font-medium">
                  {formatShowTime(show)}
                </time>
                {show.state === 'LIVE' ? (
                  <Badge variant="pill" color="red">
                    {t('discover:venueDetailView.liveNow')}
                  </Badge>
                ) : null}
              </span>
              {show.description ? (
                <FormattedDescription
                  text={show.description}
                  className="text-foreground-secondary space-y-1.5 text-sm leading-relaxed"
                />
              ) : null}
            </li>
          ))}
          {events.map((event) => (
            <li key={event.id} className="flex flex-col gap-1 py-2.5 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <time dateTime={event.startAt} className="font-medium">
                  {formatScheduleWindow(
                    event.startAt,
                    event.endAt ?? event.startAt,
                    ' ',
                  )}
                </time>
                <Link
                  to="/events/$eventId"
                  params={{ eventId: event.id }}
                  className="font-semibold underline-offset-2 hover:underline"
                >
                  {event.title}
                </Link>
              </span>
              {event.description ? (
                <FormattedDescription
                  text={event.description}
                  className="text-foreground-secondary space-y-1.5 text-sm leading-relaxed"
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
