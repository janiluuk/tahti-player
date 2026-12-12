import { MapPinIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, MediaArtwork } from '@tahti-player/ui';

import type { CalendarEvent } from '../../api/event-calendar';
import type { ImageShape } from '../../hooks/useImageShape';
import { cn } from '../../lib/cn';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { ImageLightbox } from '../ImageLightbox';
import { EventImageLoading } from './EventImageLoading';
import { EventTicketBadge } from './EventTicketBadge';

/** Title, time, place and ticket state laid over the full-screen banner. */
export function EventBannerOverlay({ event }: { event: CalendarEvent }) {
  const place = event.venue?.name ?? event.place;
  const city = event.venue?.city || event.location;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-1.5">
      <h2 className="text-xl font-bold sm:text-2xl">{event.title}</h2>
      <p className="text-sm text-white/85">
        <time dateTime={event.startAt}>
          {formatScheduleWindow(event.startAt, event.endAt)}
        </time>
      </p>
      {place || city ? (
        <p className="flex items-center gap-1.5 text-sm text-white/85">
          <MapPinIcon size={14} aria-hidden className="shrink-0" />
          {[place, city].filter(Boolean).join(', ')}
        </p>
      ) : null}
      <div>
        <EventTicketBadge event={event} />
      </div>
    </div>
  );
}

/**
 * The event's banner: wide across the top of the page, or at its own
 * height when it stands taller than wide (`shape.portrait`), so a poster
 * shows whole. With a banner set, pressing it opens it full screen with
 * the event's essentials laid over it.
 */
export function EventBanner({
  event,
  shape,
  className,
  children,
}: {
  event: CalendarEvent;
  shape: ImageShape | null;
  className?: string;
  children?: ReactNode;
}) {
  const { t } = useTranslation('web');
  const [open, setOpen] = useState(false);
  const portrait = Boolean(shape?.portrait);
  const artwork = (
    <MediaArtwork
      src={event.imageUrl}
      renditionWidth={1280}
      alt={t('eventPage.bannerAlt', { title: event.title })}
      seed={event.id}
      fit={portrait ? 'contain' : 'cover'}
      loadingPlaceholder={<EventImageLoading />}
    />
  );
  return (
    <section
      data-testid="event-hero"
      data-shape={portrait ? 'portrait' : 'wide'}
      className={cn(
        'relative overflow-hidden rounded-xl shadow-2xl',
        className,
      )}
    >
      <div
        className={cn(
          'relative w-full overflow-hidden',
          portrait
            ? 'max-h-[80vh]'
            : 'aspect-[16/9] sm:aspect-[2/1] lg:aspect-[21/9]',
        )}
        style={
          portrait && shape
            ? { aspectRatio: `${shape.width} / ${shape.height}` }
            : undefined
        }
      >
        {event.imageUrl ? (
          <Button
            variant="plain"
            size="flexible"
            className="block h-full w-full cursor-zoom-in rounded-none active:scale-100"
            aria-label={t('eventPage.viewBanner')}
            data-testid="event-banner-open"
            onClick={() => setOpen(true)}
          >
            {artwork}
          </Button>
        ) : (
          artwork
        )}
      </div>
      {children}
      {open && event.imageUrl ? (
        <ImageLightbox
          images={[{ imageUrl: event.imageUrl, title: event.title }]}
          index={0}
          label={t('eventPage.bannerViewer', { title: event.title })}
          onClose={() => setOpen(false)}
          overlay={<EventBannerOverlay event={event} />}
        />
      ) : null}
    </section>
  );
}
