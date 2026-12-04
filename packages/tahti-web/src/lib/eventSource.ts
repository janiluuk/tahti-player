import { i18n } from '@tahti-player/i18n';

/** Which public event lists to load: everything, events artists posted, or
 * listings imported from the cities' event calendars. */
export type EventsHosted = 'all' | 'artists' | 'listings';

export function isImportedListing(event: {
  importedFrom?: string | null;
}): boolean {
  return Boolean(event.importedFrom);
}

/** Name of the outside calendar an imported listing came from, or null for
 * an event an artist posted. */
export function eventSourceLabel(
  importedFrom: string | null | undefined,
): string | null {
  if (!importedFrom) {
    return null;
  }
  if (importedFrom === 'linkedevents-espooevents') {
    return i18n.t('web:eventSource.espoo');
  }
  if (importedFrom.startsWith('linkedevents-')) {
    return i18n.t('web:eventSource.helsinki');
  }
  return i18n.t('web:eventSource.other');
}

/** Who to name on an event card: the source calendar for an imported
 * listing (its host is the Tahti account, not a performer), else the artist. */
export function eventHostLabel(event: {
  importedFrom?: string | null;
  artistDisplayName: string;
}): string {
  return eventSourceLabel(event.importedFrom) ?? event.artistDisplayName;
}

export function matchesHosted(
  event: { importedFrom?: string | null },
  hosted: EventsHosted,
): boolean {
  if (hosted === 'artists') {
    return !isImportedListing(event);
  }
  if (hosted === 'listings') {
    return isImportedListing(event);
  }
  return true;
}
