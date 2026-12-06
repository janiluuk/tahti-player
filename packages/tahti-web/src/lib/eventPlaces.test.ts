import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../api/event-calendar';
import { groupEventsByPlace, placeCoords } from './eventPlaces';

const event = (id: string, place: Partial<CalendarEvent>) =>
  ({
    id,
    title: id,
    venue: null,
    location: null,
    place: null,
    ...place,
  }) as CalendarEvent;

describe('eventPlaces', () => {
  it('finds a town in a typed address, Swedish names included', () => {
    expect(placeCoords('Kaapelitehdas, 00180 Helsinki')?.name).toBe('Helsinki');
    expect(placeCoords('Åbo')?.at).toEqual(placeCoords('Turku')?.at);
  });

  it('groups events per town, biggest first, and counts the rest', () => {
    const { groups, unplaced } = groupEventsByPlace([
      event('a', { location: 'Turku, Finland' }),
      event('b', { location: 'Helsinki' }),
      event('c', { venue: { city: 'Helsingfors' } as CalendarEvent['venue'] }),
      event('d', { location: 'Online' }),
    ]);
    expect(groups.map((group) => group.events.map((e) => e.id))).toEqual([
      ['b', 'c'],
      ['a'],
    ]);
    expect(unplaced).toBe(1);
  });
});
