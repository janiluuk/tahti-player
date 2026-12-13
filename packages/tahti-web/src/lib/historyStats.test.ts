import { describe, expect, it } from 'vitest';

import type { HistoryEntry } from '../stores/libraryStore';
import {
  dailyListeningMs,
  formatHour,
  monthLabelsShort,
  weekdayLabelsShort,
} from './historyStats';
import { applyLocale } from './locale';

function entry(playedAt: string): HistoryEntry {
  return {
    playedAt,
    playable: {
      id: `track-${playedAt}`,
      kind: 'track',
      title: 'Track',
      artist: 'Artist',
      streamUrl: 'https://example.com/a.mp3',
    },
  } as HistoryEntry;
}

describe('dailyListeningMs', () => {
  const now = new Date('2026-09-25T12:00:00Z');

  it('pads an empty history to a 12-month window', () => {
    expect(dailyListeningMs([], now)).toEqual([
      { date: '2025-09-25', value: 0 },
      { date: '2026-09-25', value: 0 },
    ]);
  });

  it('keeps played days between the padded endpoints and drops older ones', () => {
    const days = dailyListeningMs(
      [entry('2026-09-20T10:00:00Z'), entry('2024-01-01T10:00:00Z')],
      now,
    );
    expect(days.map((d) => d.date)).toEqual([
      '2025-09-25',
      '2026-09-20',
      '2026-09-25',
    ]);
    expect(days[1]!.value).toBeGreaterThan(0);
  });

  it('files a play under the local day it happened, like the weekday chart', () => {
    const justAfterMidnight = new Date(2026, 8, 22, 0, 30);
    const days = dailyListeningMs(
      [entry(justAfterMidnight.toISOString())],
      new Date(2026, 8, 25, 12),
    );
    expect(days.map((d) => d.date)).toContain('2026-09-22');
    expect(days.map((d) => d.date)).not.toContain('2026-09-21');
  });
});

describe('calendar labels', () => {
  it('follow the app language', async () => {
    expect(weekdayLabelsShort()[0]).toBe('Mon');
    await applyLocale('fi_FI');
    try {
      expect(weekdayLabelsShort()[0]).toBe('ma');
      expect(monthLabelsShort()).toHaveLength(12);
    } finally {
      await applyLocale('en_US');
    }
  });
});

describe('formatHour', () => {
  it('writes the hour in 24-hour time like the clock face', () => {
    expect(formatHour(0)).toBe('00:00');
    expect(formatHour(9)).toBe('09:00');
    expect(formatHour(23)).toBe('23:00');
  });
});
