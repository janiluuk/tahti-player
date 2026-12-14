import { MapPinIcon } from 'lucide-react';
import { type ComponentProps, type CSSProperties, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, MediaArtwork } from '@tahti-player/ui';

import type { CalendarEvent } from '../../api/event-calendar';
import type { ImageShape } from '../../hooks/useImageShape';
import { cn } from '../../lib/cn';
import { formatEventWhen } from '../../lib/scheduleTime';
import { useEventBrowseStore } from '../../stores/eventBrowseStore';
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
          {formatEventWhen(event.startAt, event.endAt)}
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
 * The event's banner at the picture's own proportions, never cropped: a
 * wide picture spans the page, a poster (`shape.portrait`) stands beside
 * the event details on large screens. With a banner set, pressing it opens
 * it full screen with the event's essentials laid over it.
 */
export function EventBanner({
  event,
  shape,
  className,
  children,
  footer,
  step,
}: {
  event: CalendarEvent;
  shape: ImageShape | null;
  className?: string;
  children?: ReactNode;
  footer?: ReactNode;
  step?: ComponentProps<typeof ImageLightbox>['step'];
}) {
  const { t } = useTranslation(['web', 'discover']);
  const open = useEventBrowseStore((state) => state.viewerEventId === event.id);
  const setViewerEventId = useEventBrowseStore(
    (state) => state.setViewerEventId,
  );
  const setOpen = (value: boolean) => setViewerEventId(value ? event.id : null);
  const portrait = Boolean(shape?.portrait);
  const artwork = (
    <MediaArtwork
      src={event.imageUrl}
      renditionWidth={1280}
      alt={t('discover:eventPage.bannerAlt', { title: event.title })}
      seed={event.id}
      fit="contain"
      loadingPlaceholder={<EventImageLoading />}
    />
  );
  return (
    <section
      data-testid="event-hero"
      data-shape={portrait ? 'portrait' : 'wide'}
      className={cn(
        'relative overflow-hidden rounded-xl shadow-2xl',
        !portrait && 'sm:h-[min(calc(100dvh-11rem),44rem)]',
        className,
      )}
    >
      <div
        className={cn(
          'relative aspect-(--banner-ratio) w-full overflow-hidden',
          portrait
            ? 'max-h-[min(80dvh,56rem)]'
            : 'max-h-[60dvh] sm:aspect-auto sm:h-full sm:max-h-none',
        )}
        style={
          {
            '--banner-ratio': shape
              ? `${shape.width} / ${shape.height}`
              : '16 / 9',
          } as CSSProperties
        }
      >
        {event.imageUrl ? (
          <Button
            variant="plain"
            size="flexible"
            className="block h-full w-full cursor-zoom-in rounded-none active:scale-100"
            aria-label={t('discover:eventPage.viewBanner')}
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
      {footer ? (
        <div
          data-testid="event-hero-footer"
          className="sm:from-background sm:via-background/85 relative px-4 pt-3 pb-4 sm:absolute sm:inset-x-0 sm:bottom-0 sm:bg-linear-to-t sm:to-transparent sm:px-6 sm:pt-20 sm:pb-5"
        >
          {footer}
        </div>
      ) : null}
      {open && event.imageUrl ? (
        <ImageLightbox
          images={[{ imageUrl: event.imageUrl, title: event.title }]}
          index={0}
          label={t('discover:eventPage.bannerViewer', { title: event.title })}
          onClose={() => setOpen(false)}
          overlay={<EventBannerOverlay event={event} />}
          step={step}
        />
      ) : null}
    </section>
  );
}
