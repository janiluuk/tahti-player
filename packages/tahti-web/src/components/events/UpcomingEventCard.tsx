import { useNavigate } from '@tanstack/react-router';
import { CalendarDaysIcon, MapPinIcon, UserIcon } from 'lucide-react';

import { Card, MediaArtwork } from '@tahti-player/ui';

import type { UpcomingEvent } from '../../api/upcoming-events';
import { eventHostLabel } from '../../lib/eventSource';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { useRememberEventRow } from './EventBrowseRow';
import { EventImageLoading } from './EventImageLoading';

export function upcomingEventPlace(event: UpcomingEvent): string {
  const name = event.venue?.name ?? event.place;
  const city = event.venue?.city || event.location;
  return [name, city].filter(Boolean).join(', ');
}

/** One upcoming event as a `Card`: banner (or host avatar, else the default
 * artwork), title, start time, host and place. Opens the event page. */
export function UpcomingEventCard({ event }: { event: UpcomingEvent }) {
  const navigate = useNavigate();
  const rememberRow = useRememberEventRow();
  const open = () => {
    rememberRow();
    void navigate({ to: '/events/$eventId', params: { eventId: event.id } });
  };
  const place = upcomingEventPlace(event);
  return (
    <Card
      surface="neutral"
      image={
        <MediaArtwork
          size="fill"
          src={event.imageUrl ?? event.avatarUrl ?? undefined}
          alt=""
          seed={event.id}
          loadingPlaceholder={<EventImageLoading />}
        />
      }
      itemName={event.title}
      title={
        <span
          data-testid="event-card-title"
          className="line-clamp-2 whitespace-normal"
          title={event.title}
        >
          {event.title}
        </span>
      }
      subtitle={
        <span className="flex flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-1">
            <CalendarDaysIcon size={12} className="shrink-0" aria-hidden />
            <time
              dateTime={event.startAt}
              className="truncate font-semibold"
              data-testid="event-card-start"
            >
              {formatScheduleWindow(event.startAt, null, ' · ', event.timezone)}
            </time>
          </span>
          <span className="flex min-w-0 items-center gap-1">
            <UserIcon size={12} className="shrink-0" aria-hidden />
            <span className="truncate" title={eventHostLabel(event)}>
              {eventHostLabel(event)}
            </span>
          </span>
          {place ? (
            <span className="flex min-w-0 items-start gap-1">
              <MapPinIcon size={12} className="mt-0.5 shrink-0" aria-hidden />
              <span
                data-testid="event-card-venue"
                className="line-clamp-2 whitespace-normal"
                title={place}
              >
                {place}
              </span>
            </span>
          ) : null}
        </span>
      }
      onClick={open}
    />
  );
}
