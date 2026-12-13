import { Link } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  GlobeIcon,
  MapPinIcon,
  PencilIcon,
  RssIcon,
  TicketIcon,
} from 'lucide-react';
import { useEffect } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  backButtonCornerClassName,
  BackButtonLink,
  Badge,
  Button,
  ButtonLink,
  CopyButton,
  ExternalLink,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  eventsIcsUrl,
  fetchPublicEvent,
  googleCalendarUrl,
  type CalendarEvent,
} from '../api/event-calendar';
import { EventComments } from '../components/EventComments';
import { EventBanner } from '../components/events/EventBanner';
import { EventBannerBackdrop } from '../components/events/EventBannerBackdrop';
import { eventLocalTime } from '../components/events/EventCard';
import { EventDescription } from '../components/events/EventDescription';
import { EventGallery } from '../components/events/EventGallery';
import { EventLineup } from '../components/events/EventLineup';
import { EventParticipantChips } from '../components/events/EventParticipantChips';
import { EventPriceLabel } from '../components/events/EventPriceLabel';
import { EventStatusBadge } from '../components/events/EventStatusBadge';
import { EventTicketBadge } from '../components/events/EventTicketBadge';
import { HideListingButton } from '../components/events/HideListingButton';
import { useEventBrowse } from '../components/events/useEventBrowse';
import {
  PageEmpty,
  PageErrorBanner,
  PageLoading,
} from '../components/PageStates';
import { useEscapeBack } from '../hooks/useEscapeBack';
import { useImageShape } from '../hooks/useImageShape';
import { cn } from '../lib/cn';
import { eventSourceLabel, eventSourceSite } from '../lib/eventSource';
import { facebookEventUrl } from '../lib/facebookEvent';
import { formatEventWhen } from '../lib/scheduleTime';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { useAuthStore } from '../stores/authStore';
import {
  useEventBrowseStore,
  type EventNeighbours,
} from '../stores/eventBrowseStore';

function EventBrowseNav({
  neighbours,
  onGo,
  overlay = false,
}: {
  neighbours: EventNeighbours;
  onGo: (direction: 'next' | 'previous') => void;
  overlay?: boolean;
}) {
  const { t } = useTranslation('web');
  const { previous, next } = neighbours;
  const previousLabel = previous
    ? t('eventPage.previousEvent', { title: previous.title })
    : t('eventPage.noPreviousEvent');
  const nextLabel = next
    ? t('eventPage.nextEvent', { title: next.title })
    : t('eventPage.noNextEvent');
  const arrowClassName = overlay
    ? 'bg-background/70 hover:bg-background/90 pointer-events-auto size-10 rounded-full shadow-lg backdrop-blur-sm disabled:opacity-0'
    : undefined;
  return (
    <nav
      aria-label={t('eventPage.browse')}
      data-testid="event-browse"
      className={
        overlay
          ? 'pointer-events-none absolute inset-0 flex items-center justify-between px-2 sm:px-3'
          : 'flex items-center gap-1'
      }
    >
      <Tooltip content={previousLabel} side={overlay ? 'right' : 'bottom'}>
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={previousLabel}
          disabled={!previous}
          data-testid="event-previous"
          className={arrowClassName}
          onClick={() => onGo('previous')}
        >
          <ChevronLeftIcon size={overlay ? 22 : 18} aria-hidden />
        </Button>
      </Tooltip>
      <span
        data-testid="event-browse-position"
        className={cn(
          'text-xs whitespace-nowrap tabular-nums',
          overlay
            ? 'bg-background/70 text-foreground absolute top-2 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-1 backdrop-blur-sm'
            : 'text-foreground-secondary min-w-12 text-center',
        )}
      >
        {t('uxFollowupsPages.eventPosition', {
          position: neighbours.position,
          total: neighbours.total,
        })}
      </span>
      <Tooltip content={nextLabel} side={overlay ? 'left' : 'bottom'}>
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={nextLabel}
          disabled={!next}
          data-testid="event-next"
          className={arrowClassName}
          onClick={() => onGo('next')}
        >
          <ChevronRightIcon size={overlay ? 22 : 18} aria-hidden />
        </Button>
      </Tooltip>
    </nav>
  );
}

/** When, where and with whom, right under the title: the header already
 * names the event and its host, so this repeats neither. */
function EventFacts({ event }: { event: CalendarEvent }) {
  const { t } = useTranslation('web');
  const cancelled = event.status === 'CANCELLED';
  const localTime = eventLocalTime(event.startAt, event.timezone);
  const place = event.venue?.name ?? event.place;
  const city = event.venue?.city || event.location;
  const participants = event.participants.filter(
    (participant) => participant.status === 'ACCEPTED',
  );
  const ticketUrl = event.ticketUrl ?? event.eventUrl;
  const sourceSite = eventSourceSite(event.importedFrom);
  const sourceLink =
    eventSourceLabel(event.importedFrom) && event.eventUrl
      ? event.eventUrl
      : null;
  return (
    <section
      data-testid="event-facts"
      className="text-foreground-secondary flex flex-col gap-1.5 text-sm"
    >
      {cancelled || event.visibility === 'FANS' || event.ticketStatus ? (
        <div className="flex flex-wrap items-center gap-2">
          <EventStatusBadge status={event.status} />
          <EventTicketBadge event={event} />
          {event.visibility === 'FANS' ? (
            <Badge variant="pill" color="purple">
              {t('events.fansOnly')}
            </Badge>
          ) : null}
        </div>
      ) : null}
      <p className="flex flex-wrap items-center gap-1.5">
        <CalendarDaysIcon size={15} aria-hidden className="shrink-0" />
        <time
          dateTime={event.startAt}
          className={cn('text-foreground', cancelled && 'line-through')}
        >
          {formatEventWhen(event.startAt, event.endAt)}
        </time>
        {localTime && event.timezone ? (
          <span data-testid="event-local-time">
            ·{' '}
            {t('events.localTime', {
              time: localTime,
              zone: event.timezone.replace(/_/g, ' '),
            })}
          </span>
        ) : null}
      </p>
      {place || city ? (
        <p data-testid="event-place" className="flex items-center gap-1.5">
          <MapPinIcon size={15} aria-hidden className="shrink-0" />
          <span className="min-w-0">
            {event.venue ? (
              <Link
                to="/v/$slug"
                params={{ slug: event.venue.slug }}
                className="text-foreground font-semibold hover:underline"
              >
                {event.venue.name}
              </Link>
            ) : (
              place
            )}
            {place && city ? ', ' : null}
            {city}
          </span>
        </p>
      ) : null}
      {cancelled ? null : <EventPriceLabel event={event} />}
      <EventParticipantChips participants={participants} showStatus={false} />
      <EventLineup lineup={event.lineup} />
      {ticketUrl && !cancelled ? (
        <ExternalLink
          href={ticketUrl}
          className="text-primary-strong inline-flex w-fit items-center gap-1.5"
        >
          <TicketIcon size={15} aria-hidden />
          {event.ticketUrl ? t('events.tickets') : t('events.eventLink')}
        </ExternalLink>
      ) : null}
      {sourceLink ? (
        <ExternalLink
          href={sourceLink}
          className="text-primary-strong inline-flex w-fit items-center gap-1.5"
          data-testid="event-source-link"
        >
          <GlobeIcon size={15} aria-hidden className="shrink-0" />
          {sourceSite
            ? t('eventSource.openOn', { site: sourceSite })
            : t('eventSource.organiserPage')}
        </ExternalLink>
      ) : null}
    </section>
  );
}

/** Public page for one published or cancelled event (`/events/$eventId`). */
export function EventView({ eventId }: { eventId: string }) {
  const { t } = useTranslation('web');
  useEscapeBack();
  const viewer = useAuthStore((state) => state.user);
  const {
    data: event,
    loading,
    error,
    retry,
  } = useSnapshotFetch<CalendarEvent | null>(`event:${eventId}`, async () =>
    apiResult(await fetchPublicEvent(eventId)),
  );
  const { neighbours, go, swipeHandlers } = useEventBrowse(eventId);
  useEffect(
    () => () => {
      const { viewerEventId, setViewerEventId } =
        useEventBrowseStore.getState();
      if (viewerEventId === eventId) {
        setViewerEventId(null);
      }
    },
    [eventId],
  );
  const bannerShape = useImageShape(event?.imageUrl);
  const arrival = useEventBrowseStore((state) =>
    state.arrival?.eventId === eventId ? state.arrival.direction : null,
  );
  const actions = neighbours ? (
    <EventBrowseNav neighbours={neighbours} onGo={go} />
  ) : undefined;

  const corner = (
    <Tooltip
      content={t('eventPage.backToEvents')}
      side="right"
      wrapperClassName={backButtonCornerClassName}
    >
      <BackButtonLink
        to="/discover"
        search={{ tab: 'events' }}
        aria-label={t('eventPage.backToEvents')}
      />
    </Tooltip>
  );

  if (loading) {
    return (
      <ViewShell title={t('events.calendar')} corner={corner} actions={actions}>
        <PageLoading label={t('events.loading')} />
      </ViewShell>
    );
  }
  if (!event) {
    return (
      <ViewShell title={t('events.calendar')} corner={corner} actions={actions}>
        <PageEmpty
          title={t('events.notFound')}
          description={t('events.notFoundDescription')}
        />
      </ViewShell>
    );
  }

  const portrait = Boolean(bannerShape?.portrait);
  const sourceLabel = eventSourceLabel(event.importedFrom);
  const facebookLink = facebookEventUrl(event.eventUrl);
  const backdrop = (
    <EventBannerBackdrop
      key={event.id}
      src={event.imageUrl}
      seed={event.id}
      className="tahti-backdrop-fade-in inset-x-0 top-0 bottom-auto h-[min(85vh,56rem)]"
    />
  );

  return (
    <ViewShell
      title={event.title}
      subtitle={
        sourceLabel ? (
          <span data-testid="event-source">{sourceLabel}</span>
        ) : event.channelSlug ? (
          <Link
            to="/channel/$slug"
            params={{ slug: event.channelSlug }}
            className="hover:underline"
            data-testid="event-host-link"
          >
            {event.artistDisplayName || event.artistUsername}
          </Link>
        ) : (
          <Link
            to="/u/$username"
            params={{ username: event.artistUsername }}
            className="hover:underline"
            data-testid="event-host-link"
          >
            {event.artistDisplayName || event.artistUsername}
          </Link>
        )
      }
      corner={
        <>
          {backdrop}
          {corner}
        </>
      }
      data-testid="event-page"
      classes={{
        root: 'isolate',
        content: 'mx-auto w-full max-w-2xl lg:max-w-5xl',
      }}
    >
      <div
        key={event.id}
        data-testid="event-browse-surface"
        data-arrival={arrival ?? undefined}
        className={cn(
          portrait
            ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6'
            : 'flex flex-col gap-4 lg:gap-6',
          arrival === 'next' && 'tahti-poster-enter-next',
          arrival === 'previous' && 'tahti-poster-enter-previous',
        )}
        {...swipeHandlers}
      >
        <EventBanner
          event={event}
          shape={bannerShape}
          className={portrait ? 'lg:col-start-2 lg:row-start-1' : undefined}
          footer={portrait ? undefined : <EventFacts event={event} />}
          step={
            neighbours
              ? {
                  previous: neighbours.previous
                    ? {
                        label: t('eventPage.previousEvent', {
                          title: neighbours.previous.title,
                        }),
                        go: () => go('previous'),
                      }
                    : null,
                  next: neighbours.next
                    ? {
                        label: t('eventPage.nextEvent', {
                          title: neighbours.next.title,
                        }),
                        go: () => go('next'),
                      }
                    : null,
                }
              : undefined
          }
        >
          {neighbours ? (
            <EventBrowseNav neighbours={neighbours} onGo={go} overlay />
          ) : null}
        </EventBanner>
        <div
          className={
            portrait
              ? 'contents'
              : 'flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6'
          }
        >
          <div
            data-testid="event-main"
            className={cn(
              'flex min-w-0 flex-1 flex-col gap-4',
              portrait && 'lg:col-start-1 lg:row-span-2 lg:row-start-1',
            )}
          >
            {error ? (
              <PageErrorBanner
                title={t('pageStates.refreshFailed')}
                description={error}
                onRetry={retry}
              />
            ) : null}
            {portrait ? <EventFacts event={event} /> : null}
            {viewer && viewer.username === event.artistUsername ? (
              <div className="flex justify-end">
                <ButtonLink
                  to="/events/$eventId/edit"
                  params={{ eventId: event.id }}
                  size="sm"
                  variant="secondary"
                  className="gap-1.5"
                >
                  <PencilIcon size={14} aria-hidden />
                  {t('eventPage.edit')}
                </ButtonLink>
              </div>
            ) : null}
            {event.description ? (
              <EventDescription text={event.description} />
            ) : null}
            <EventGallery
              images={event.gallery}
              title={event.title}
              seed={event.id}
            />
          </div>
          <aside
            aria-label={t('eventPage.sidePanel')}
            data-testid="event-side-panel"
            className={cn(
              'flex min-w-0 flex-col gap-4',
              portrait
                ? 'lg:col-start-2 lg:row-start-2'
                : 'lg:sticky lg:top-0 lg:w-80 lg:shrink-0',
            )}
          >
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {event.status !== 'CANCELLED' ? (
                <Tooltip content={t('events.addToCalendar')}>
                  <ExternalLink
                    href={googleCalendarUrl(event)}
                    aria-label={t('events.addToCalendar')}
                    data-testid="event-add-to-calendar"
                    className="border-border text-primary-strong hover:bg-background-secondary size-9 justify-center rounded-md border-2 no-underline"
                  >
                    <CalendarPlusIcon size={17} aria-hidden />
                  </ExternalLink>
                </Tooltip>
              ) : null}
              {sourceLabel ? null : (
                <ExternalLink
                  href={eventsIcsUrl(event.artistUsername)}
                  className="text-primary-strong inline-flex items-center gap-1.5"
                >
                  <RssIcon size={15} aria-hidden />
                  {t('events.downloadIcs')}
                </ExternalLink>
              )}
              {facebookLink ? (
                <ExternalLink
                  href={facebookLink}
                  className="text-primary-strong inline-flex items-center gap-1.5"
                  data-testid="event-facebook-link"
                >
                  <ExternalLinkIcon size={15} aria-hidden />
                  {t('events.facebookEvent')}
                </ExternalLink>
              ) : null}
              <CopyButton
                text={window.location.href}
                label={t('events.share')}
              />
              {sourceLabel &&
              viewer?.isBoard &&
              event.status !== 'CANCELLED' ? (
                <HideListingButton eventId={event.id} />
              ) : null}
            </div>
            {event.status !== 'CANCELLED' ? (
              <EventComments
                eventId={event.id}
                isHost={Boolean(
                  viewer && viewer.username === event.artistUsername,
                )}
              />
            ) : null}
          </aside>
        </div>
      </div>
    </ViewShell>
  );
}
