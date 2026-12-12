import type { CalendarEvent } from '../api/event-calendar';
import coords from './finlandPlaceCoords.json';

type Coords = [number, number];

const ENTRIES = Object.entries(coords as Record<string, number[]>).filter(
  (entry): entry is [string, Coords] => entry[1].length === 2,
);

const CANONICAL_NAME = new Map<string, string>();
for (const [name, at] of ENTRIES) {
  const key = at.join(',');
  if (!CANONICAL_NAME.has(key)) {
    CANONICAL_NAME.set(key, name.replace(/_/g, ' '));
  }
}

const COORDS_BY_PLACE = new Map<string, { name: string; at: Coords }>(
  ENTRIES.map(([name, at]) => [
    normalize(name),
    { name: CANONICAL_NAME.get(at.join(',')) ?? name, at },
  ]),
);

function normalize(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\d{5}\b/g, '')
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('fi');
}

export function placeCoords(
  place: string | null | undefined,
): { name: string; at: Coords } | null {
  if (!place) {
    return null;
  }
  for (const part of place.split(/[,/]/)) {
    const found = COORDS_BY_PLACE.get(normalize(part));
    if (found) {
      return found;
    }
  }
  return null;
}

export function eventPlace(event: CalendarEvent) {
  return (
    placeCoords(event.venue?.city) ??
    placeCoords(event.location) ??
    placeCoords(event.place)
  );
}

export type EventPlaceGroup = {
  key: string;
  name: string;
  at: Coords;
  /** Pinned at the venue itself rather than the town centre. */
  exact: boolean;
  events: CalendarEvent[];
};

function venueName(event: CalendarEvent): string {
  const name = event.venue?.name?.trim() || event.place?.trim() || '';
  return name || eventPlace(event)?.name || '';
}

/** Events grouped by venue when the event knows where it happens, else by
 * town, biggest first; events with neither are counted apart. */
export function groupEventsByPlace(events: CalendarEvent[]): {
  groups: EventPlaceGroup[];
  unplaced: number;
} {
  const groups = new Map<string, EventPlaceGroup>();
  let unplaced = 0;
  for (const event of events) {
    const point = event.position;
    const exact =
      point && Number.isFinite(point.lat) && Number.isFinite(point.lng)
        ? {
            name: venueName(event),
            at: [point.lat, point.lng] as Coords,
          }
        : null;
    const place = exact ?? eventPlace(event);
    if (!place) {
      unplaced += 1;
      continue;
    }
    const key = exact
      ? `venue:${place.at.map((value) => value.toFixed(4)).join(',')}`
      : `town:${place.at.join(',')}`;
    const group = groups.get(key);
    if (group) {
      group.events.push(event);
    } else {
      groups.set(key, {
        key,
        name: place.name,
        at: place.at,
        exact: Boolean(exact),
        events: [event],
      });
    }
  }
  return {
    groups: [...groups.values()].sort(
      (a, b) => b.events.length - a.events.length,
    ),
    unplaced,
  };
}
