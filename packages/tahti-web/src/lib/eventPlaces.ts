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
  events: CalendarEvent[];
};

/** Events grouped by town, biggest first; events in no known town are
 * counted apart. */
export function groupEventsByPlace(events: CalendarEvent[]): {
  groups: EventPlaceGroup[];
  unplaced: number;
} {
  const groups = new Map<string, EventPlaceGroup>();
  let unplaced = 0;
  for (const event of events) {
    const place = eventPlace(event);
    if (!place) {
      unplaced += 1;
      continue;
    }
    const key = place.at.join(',');
    const group = groups.get(key);
    if (group) {
      group.events.push(event);
    } else {
      groups.set(key, { key, name: place.name, at: place.at, events: [event] });
    }
  }
  return {
    groups: [...groups.values()].sort(
      (a, b) => b.events.length - a.events.length,
    ),
    unplaced,
  };
}
