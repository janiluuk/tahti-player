import { Link } from '@tanstack/react-router';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import type { EventPlaceGroup } from '../../lib/eventPlaces';
import { formatScheduleClock, formatScheduleDay } from '../../lib/scheduleTime';

export const MAP_PREVIEW_EVENTS = 5;

/** The first events at a place, earliest first, under one heading per day. */
export function previewDays(
  group: EventPlaceGroup,
  limit = MAP_PREVIEW_EVENTS,
) {
  const sorted = [...group.events].sort((a, b) =>
    a.startAt.localeCompare(b.startAt),
  );
  const days: Array<{ day: string; events: typeof sorted }> = [];
  for (const event of sorted.slice(0, limit)) {
    const day = formatScheduleDay(event.startAt, event.timezone);
    const last = days.at(-1);
    if (last?.day === day) {
      last.events.push(event);
    } else {
      days.push({ day, events: [event] });
    }
  }
  return { days, more: Math.max(0, sorted.length - limit) };
}

/** A small card over a map pin: the place, then its next events grouped by
 * date, each linking to its event page. */
export function EventMapPreview({
  group,
  x,
  y,
  onShowAll,
  onPointerEnter,
  onPointerLeave,
}: {
  group: EventPlaceGroup;
  x: number;
  y: number;
  onShowAll: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const { days, more } = previewDays(group);
  return (
    <div
      role="group"
      aria-label={group.name}
      data-testid="event-map-preview"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className="bg-background-secondary border-border pointer-events-auto absolute z-[500] w-64 -translate-x-1/2 -translate-y-full rounded-lg border p-3 text-sm shadow-lg"
      style={{ left: x, top: y - 14 }}
    >
      <p className="truncate font-semibold">{group.name}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {days.map(({ day, events }) => (
          <li key={day}>
            <p className="text-foreground-secondary text-xs font-semibold uppercase">
              {day}
            </p>
            <ul className="mt-0.5 flex flex-col gap-0.5">
              {events.map((event) => (
                <li key={event.id} className="flex gap-2">
                  <span className="text-foreground-secondary shrink-0 tabular-nums">
                    {formatScheduleClock(event.startAt, event.timezone)}
                  </span>
                  <Link
                    to="/events/$eventId"
                    params={{ eventId: event.id }}
                    className="truncate hover:underline"
                  >
                    {event.title}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <Button
          type="button"
          size="sm"
          variant="text"
          className="mt-1 px-0"
          onClick={onShowAll}
        >
          {t('discover:eventMap.previewMore', { count: more })}
        </Button>
      ) : null}
    </div>
  );
}
