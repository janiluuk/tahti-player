import { i18n } from '@tahti-player/i18n';

/** Which public event lists to load: everything, events artists posted, or
 * listings imported from the cities' event calendars. */
export type EventsHosted = 'all' | 'artists' | 'listings';

/** Client filter for a specific calendar: artist-posted, one Linked Events
 * tag, or empty for every source. */
export type EventsCalendarSource = '' | 'artists' | (string & {});

export function isImportedListing(event: {
  importedFrom?: string | null;
}): boolean {
  return Boolean(event.importedFrom);
}

/** Stable key used in the source filter Select. */
export function eventSourceKey(event: {
  importedFrom?: string | null;
}): string {
  const tag = event.importedFrom?.trim();
  return tag || 'artists';
}

/** Name of the outside calendar an imported listing came from, or null for
 * an event an artist posted. */
export function eventSourceLabel(
  importedFrom: string | null | undefined,
): string | null {
  if (!importedFrom) {
    return null;
  }
  switch (importedFrom) {
    case 'linkedevents-helsinki':
      return i18n.t('web:eventSource.helsinki');
    case 'linkedevents-espoo':
    case 'linkedevents-espooevents':
      return i18n.t('web:eventSource.espoo');
    case 'linkedevents-vantaa':
      return i18n.t('web:eventSource.vantaa');
    case 'facebook':
      return i18n.t('web:eventSource.facebook');
    case 'discord':
      return i18n.t('web:eventSource.discord');
    case 'konekellari':
      return i18n.t('web:eventSource.konekellari');
    case 'klubitus':
      return i18n.t('web:eventSource.klubitus');
    default:
      if (importedFrom.startsWith('linkedevents-')) {
        const place = importedFrom.slice('linkedevents-'.length).trim();
        if (place) {
          return i18n.t('web:eventSource.named', {
            name: place.charAt(0).toUpperCase() + place.slice(1),
          });
        }
      }
      return i18n.t('web:eventSource.other');
  }
}

const SOURCE_SITES: Record<string, string> = {
  facebook: 'Facebook',
  discord: 'Discord',
  konekellari: 'Konekellari',
  klubitus: 'Klubitus',
};

/** Site name for a listing whose link opens its page on that site rather
 * than an organiser's own page, or null. */
export function eventSourceSite(
  importedFrom: string | null | undefined,
): string | null {
  return (importedFrom && SOURCE_SITES[importedFrom]) || null;
}

/** Label for a source filter option, including artist-posted. */
export function eventSourceFilterLabel(source: string): string {
  if (!source || source === 'artists') {
    return i18n.t('web:eventSource.artists');
  }
  return eventSourceLabel(source) ?? i18n.t('web:eventSource.other');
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

export function matchesSource(
  event: { importedFrom?: string | null },
  source: EventsCalendarSource,
): boolean {
  return !source || eventSourceKey(event) === source;
}

/** Source keys present in the loaded list, artists first, then A–Z by label. */
export function sourceOptions(
  events: Array<{ importedFrom?: string | null }>,
  selected: EventsCalendarSource = '',
): string[] {
  const keys = new Set(events.map(eventSourceKey));
  if (selected) {
    keys.add(selected);
  }
  const rest = [...keys]
    .filter((key) => key !== 'artists')
    .sort((a, b) =>
      eventSourceFilterLabel(a).localeCompare(eventSourceFilterLabel(b)),
    );
  return keys.has('artists') ? ['artists', ...rest] : rest;
}
