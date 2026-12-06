import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink } from '@tahti-player/ui';

import type { UpcomingEvent } from '../../api/upcoming-events';
import { UpcomingEventsCarousel } from '../events/UpcomingEventsCarousel';

/** The `upcoming-events` Discover widget body: upcoming events as a
 * browsable poster carousel, soonest first, with a way to the Events tab. */
export function UpcomingEventsStrip({ events }: { events: UpcomingEvent[] }) {
  const { t } = useTranslation(['web', 'discover']);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <UpcomingEventsCarousel events={events} />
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
