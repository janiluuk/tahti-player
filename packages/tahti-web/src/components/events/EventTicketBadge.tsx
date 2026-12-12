import { toBcp47, useTranslation } from '@tahti-player/i18n';
import { Badge } from '@tahti-player/ui';

import type { ArtistEvent } from '../../api/events';
import { currentLocale } from '../../lib/locale';

/** Whether tickets are on sale, sold out or not on sale yet, as the ticket
 * seller reported it for an imported listing. Nothing for a cancelled
 * event or one without ticket state. */
export function EventTicketBadge({
  event,
}: {
  event: Pick<ArtistEvent, 'ticketStatus' | 'ticketSaleStartsAt' | 'status'>;
}) {
  const { t } = useTranslation('web');
  const locale = toBcp47(currentLocale());
  if (!event.ticketStatus || event.status === 'CANCELLED') {
    return null;
  }
  if (event.ticketStatus === 'SOLD_OUT') {
    return (
      <Badge variant="pill" color="red" data-testid="event-ticket-status">
        {t('events.ticketSoldOut')}
      </Badge>
    );
  }
  if (event.ticketStatus === 'NOT_YET') {
    const opens = event.ticketSaleStartsAt
      ? new Date(event.ticketSaleStartsAt)
      : null;
    const label =
      opens && !Number.isNaN(opens.getTime())
        ? t('events.ticketNotYetFrom', {
            date: opens.toLocaleDateString(locale, {
              day: 'numeric',
              month: 'numeric',
            }),
          })
        : t('events.ticketNotYet');
    return (
      <Badge variant="pill" color="yellow" data-testid="event-ticket-status">
        {label}
      </Badge>
    );
  }
  return (
    <Badge variant="pill" color="green" data-testid="event-ticket-status">
      {t('events.ticketOnSale')}
    </Badge>
  );
}
