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
    expect(placeCoords('Åbo')).toEqual(placeCoords('Turku'));
  });

  it('groups events per town, biggest first, and counts the rest', () => {
    const { groups, unplaced } = groupEventsByPlace([
      event('a', { location: 'Turku, Finland' }),
      event('b', { venue: { city: 'Helsingfors' } as CalendarEvent['venue'] }),
      event('c', { location: 'Helsinki' }),
      event('d', { location: 'Online' }),
    ]);
    expect(groups.map((group) => group.events.map((e) => e.id))).toEqual([
      ['b', 'c'],
      ['a'],
    ]);
    expect(groups[0]?.name).toBe('Helsinki');
    expect(unplaced).toBe(1);
  });

  it('pins events at their venue when the position is known', () => {
    const { groups } = groupEventsByPlace([
      event('a', {
        place: 'Tavastia',
        location: 'Helsinki',
        position: { lat: 60.16862, lng: 24.93136 },
      }),
      event('b', {
        place: 'Tavastia',
        location: 'Helsinki',
        position: { lat: 60.168621, lng: 24.931361 },
      }),
      event('c', {
        place: 'On the Rocks',
        location: 'Helsinki',
        position: { lat: 60.1652, lng: 24.9384 },
      }),
      event('d', { place: 'Somewhere', location: 'Helsinki' }),
    ]);
    expect(
      groups.map((group) => [group.name, group.exact, group.events.length]),
    ).toEqual([
      ['Tavastia', true, 2],
      ['On the Rocks', true, 1],
      ['Helsinki', false, 1],
    ]);
  });
});
