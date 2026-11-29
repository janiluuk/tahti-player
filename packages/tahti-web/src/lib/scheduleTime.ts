import { toBcp47 } from '@tahti-player/i18n';

import { currentLocale } from './locale';

function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

function zoneOption(timeZone?: string | null) {
  return timeZone && isKnownTimeZone(timeZone) ? { timeZone } : {};
}

/** The day of a scheduled moment in the app language: `Mon, Nov 3` /
 * `ma 3.11.`. */
export function formatScheduleDay(
  at: string | Date,
  timeZone?: string | null,
): string {
  return new Date(at).toLocaleDateString(toBcp47(currentLocale()), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...zoneOption(timeZone),
  });
}

/** The time of day on a 24-hour clock in every language, with that
 * language's separator: `18:00` in English, `18.00` in Finnish. */
export function formatScheduleClock(
  at: string | Date,
  timeZone?: string | null,
): string {
  return new Date(at).toLocaleTimeString(toBcp47(currentLocale()), {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
    ...zoneOption(timeZone),
  });
}

/** `18:00–19:00`, or just the start without an end. */
export function formatScheduleTimeRange(
  startAt: string | Date,
  endAt?: string | Date | null,
  timeZone?: string | null,
): string {
  const from = formatScheduleClock(startAt, timeZone);
  return endAt ? `${from}–${formatScheduleClock(endAt, timeZone)}` : from;
}

/** The one date-and-time format for events, parties, shows and schedules:
 * `Mon, Nov 3 · 18:00–19:00`. Schedules keep their time of day, so they
 * never go through `ListingDate`. With `timeZone` (IANA) the day and times
 * are those of that zone; an unknown zone falls back to the viewer's. */
export function formatScheduleWindow(
  startAt: string | Date,
  endAt?: string | Date | null,
  separator = ' · ',
  timeZone?: string | null,
): string {
  return `${formatScheduleDay(startAt, timeZone)}${separator}${formatScheduleTimeRange(startAt, endAt, timeZone)}`;
}
