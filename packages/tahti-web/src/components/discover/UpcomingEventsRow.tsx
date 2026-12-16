import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink, Toggle } from '@tahti-player/ui';

import type { UpcomingEvent } from '../../api/upcoming-events';
import { isEventOnDay } from '../../lib/eventOnDay';
import { UpcomingEventsCarousel } from '../events/UpcomingEventsCarousel';

/** The `upcoming-events` Discover widget body: upcoming events as a
 * browsable poster carousel, soonest first, with a switch to only today's
 * events and a way to the Events tab. */
export function UpcomingEventsStrip({
  events,
  maxEvents,
}: {
  events: UpcomingEvent[];
  maxEvents?: number;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const [todayOnly, setTodayOnly] = useState(false);
  const pool = todayOnly
    ? events.filter((event) => isEventOnDay(event))
    : events;
  const shown = maxEvents === undefined ? pool : pool.slice(0, maxEvents);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Toggle
        checked={todayOnly}
        onChange={setTodayOnly}
        label={t('discover:discoverEvents.todayOnly')}
        showLabel
        className="self-start"
      />
      {shown.length > 0 ? (
        <UpcomingEventsCarousel
          key={todayOnly ? 'today' : 'all'}
          events={shown}
        />
      ) : (
        <p className="text-foreground-secondary text-sm">
          {t('discover:discoverEvents.nothingToday')}
        </p>
      )}
      <ButtonLink
        to="/discover"
        search={{ tab: 'events' }}
        size="sm"
        variant="secondary"
        className="self-start"
      >
        {t('discover:discoverEvents.seeAll')}
      </ButtonLink>
    </div>
  );
}
