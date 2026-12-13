import { TagIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';

import { cn } from '../../lib/cn';
import { eventPrice, type EventPrice } from '../../lib/eventDescription';
import { formatEuros } from '../../lib/locale';

function euros(value: number): string {
  return formatEuros(Math.round(value * 100), {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });
}

export function eventPriceText(price: EventPrice, freeLabel: string): string {
  if (price.kind === 'free') {
    return freeLabel;
  }
  return price.max == null
    ? euros(price.min)
    : `${euros(price.min)} – ${euros(price.max)}`;
}

/** What the event costs, read from its description; Free when there is no
 * price and no ticket link. Renders nothing when tickets are sold but the
 * price is unknown. */
export function EventPriceLabel({
  event,
  className,
}: {
  event: { description?: string | null; ticketUrl?: string | null };
  className?: string;
}) {
  const { t } = useTranslation('web');
  const price = eventPrice(event);
  if (!price) {
    return null;
  }
  return (
    <p
      data-testid="event-price"
      className={cn('flex items-center gap-1.5', className)}
    >
      <TagIcon size={15} aria-hidden className="shrink-0" />
      <span className="sr-only">{t('events.price')}: </span>
      <span className="text-foreground font-semibold">
        {eventPriceText(price, t('events.free'))}
      </span>
    </p>
  );
}
