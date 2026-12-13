import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  formatEventWhen,
  formatScheduleWindow,
  humanScheduleDay,
} from './scheduleTime';

describe('formatScheduleWindow', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats a start-only window with day and clock', () => {
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(
      'Mon, Nov 3',
    );
    vi.spyOn(Date.prototype, 'toLocaleTimeString').mockReturnValue('18:00');
    expect(formatScheduleWindow('2026-11-03T16:00:00.000Z')).toBe(
      'Mon, Nov 3 · 18:00',
    );
  });

  it('formats a start–end window', () => {
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockReturnValue(
      'Mon, Nov 3',
    );
    vi.spyOn(Date.prototype, 'toLocaleTimeString')
      .mockReturnValueOnce('18:00')
      .mockReturnValueOnce('19:00');
    expect(
      formatScheduleWindow(
        '2026-11-03T16:00:00.000Z',
        '2026-11-03T17:00:00.000Z',
      ),
    ).toBe('Mon, Nov 3 · 18:00–19:00');
  });

  it('shows the day and times of the given time zone', () => {
    const at = '2026-11-03T23:30:00.000Z';
    expect(formatScheduleWindow(at, null, ' · ', 'Asia/Tokyo')).toMatch(
      /\b0?8[:.]30/,
    );
    expect(formatScheduleWindow(at, null, ' · ', 'America/New_York')).toMatch(
      /\b18[:.]30/,
    );
  });

  it('uses a 24-hour clock in English', () => {
    expect(
      formatScheduleWindow(
        '2026-11-03T16:00:00.000Z',
        '2026-11-03T17:30:00.000Z',
        ' · ',
        'UTC',
      ),
    ).toMatch(/16:00–17:30$/);
  });

  it('ignores an unknown time zone instead of throwing', () => {
    expect(() =>
      formatScheduleWindow(
        '2026-11-03T16:00:00.000Z',
        null,
        ' · ',
        'Mars/Base',
      ),
    ).not.toThrow();
  });
});

describe('humanScheduleDay', () => {
  const now = new Date('2026-11-03T08:00:00.000Z');
  const zone = 'Europe/Helsinki';

  it('says Today for a start later the same day', () => {
    expect(humanScheduleDay('2026-11-03T16:00:00.000Z', now, zone)).toBe(
      'Today',
    );
  });

  it('says Tomorrow for a start the next day', () => {
    expect(humanScheduleDay('2026-11-04T13:00:00.000Z', now, zone)).toBe(
      'Tomorrow',
    );
  });

  it('names the weekday for a start two days out but within 48 hours', () => {
    expect(humanScheduleDay('2026-11-05T06:00:00.000Z', now, zone)).toBe(
      'Thursday',
    );
  });

  it('keeps the date for a start 48 hours or more away', () => {
    expect(humanScheduleDay('2026-11-05T09:00:00.000Z', now, zone)).toBeNull();
  });

  it('keeps the date for a start on an earlier day', () => {
    expect(humanScheduleDay('2026-11-02T16:00:00.000Z', now, zone)).toBeNull();
  });

  it('puts the clock after the humanized day', () => {
    expect(
      formatEventWhen('2026-11-03T16:00:00.000Z', null, now, zone),
    ).toMatch(/^Today 18[:.]00$/);
  });
});
