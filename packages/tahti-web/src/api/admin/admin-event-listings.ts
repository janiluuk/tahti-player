import { mutate } from '../http';
import { isForceMock } from '../mode';

/** Board: hide an imported city listing from every public list (the daily
 * import never republishes it), or show it again. */
export function setEventListingHidden(
  eventId: string,
  hidden: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    return Promise.resolve({ ok: true });
  }
  return mutate(
    `/api/admin/events/${encodeURIComponent(eventId)}/listing`,
    'PATCH',
    { hidden },
  );
}

/** Board: run the daily city event import now (clicks within ten minutes
 * share one run). New listings appear once the worker has finished. */
export function importCityEventsNow(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (isForceMock()) {
    return Promise.resolve({ ok: true });
  }
  return mutate('/api/admin/events/import', 'POST');
}
