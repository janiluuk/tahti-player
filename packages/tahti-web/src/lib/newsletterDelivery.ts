import { i18n } from '@tahti-player/i18n';

import type { NewsletterDelivery } from '../api/studio-extras/posts';
import { dateLocaleTag } from './locale';

/** "Delivered to 2 · 1 failed · 1 bounced · 1 still sending", or null when
 * nothing has been sent. */
export function newsletterDeliverySummary(
  delivery: NewsletterDelivery | undefined,
): string | null {
  if (!delivery) {
    return null;
  }
  const total =
    delivery.queued + delivery.sent + delivery.failed + delivery.bounced;
  if (total === 0) {
    return null;
  }
  const n = (value: number) => value.toLocaleString(dateLocaleTag());
  const parts = [
    i18n.t('studio:newsletterDelivery.delivered', { count: n(delivery.sent) }),
  ];
  if (delivery.failed > 0) {
    parts.push(
      i18n.t('studio:newsletterDelivery.failed', { count: n(delivery.failed) }),
    );
  }
  if (delivery.bounced > 0) {
    parts.push(
      i18n.t('studio:newsletterDelivery.bounced', {
        count: n(delivery.bounced),
      }),
    );
  }
  if (delivery.queued > 0) {
    parts.push(
      i18n.t('studio:newsletterDelivery.sending', {
        count: n(delivery.queued),
      }),
    );
  }
  return parts.join(' · ');
}
