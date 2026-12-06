import type { CalendarEvent } from '../api/event-calendar';
import coords from './finlandPlaceCoords.json';

type Coords = [number, number];

const COORDS_BY_PLACE = new Map<string, { name: string; at: Coords }>(
  Object.entries(coords as Record<string, Coords | null>).flatMap(
    ([name, at]) =>
      at ? [[normalize(name), { name: name.replace(/_/g, ' '), at }]] : [],
  ),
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
