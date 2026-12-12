import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../../api/event-calendar';
import type { EventPlaceGroup } from '../../lib/eventPlaces';
import { previewDays } from './EventMapPreview';

const at = (id: string, startAt: string) =>
  ({ id, title: id, startAt, timezone: 'Europe/Helsinki' }) as CalendarEvent;

const group = (events: CalendarEvent[]): EventPlaceGroup => ({
  key: 'tavastia',
  name: 'Tavastia',
  at: [60.17, 24.93],
  exact: true,
  events,
});

describe('previewDays', () => {
  it('groups the earliest events by day and counts the rest', () => {
    const { days, more } = previewDays(
      group([
        at('c', '2030-06-13T17:00:00Z'),
        at('a', '2030-06-12T15:00:00Z'),
        at('b', '2030-06-12T19:00:00Z'),
        at('d', '2030-06-14T17:00:00Z'),
      ]),
      3,
    );
    expect(days.map((day) => day.events.map((event) => event.id))).toEqual([
      ['a', 'b'],
      ['c'],
    ]);
    expect(more).toBe(1);
  });
});
