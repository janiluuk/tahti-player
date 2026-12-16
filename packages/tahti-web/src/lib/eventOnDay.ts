import type { UpcomingEvent } from '../api/upcoming-events';

export function isEventOnDay(
  event: Pick<UpcomingEvent, 'startAt' | 'endAt'>,
  day: Date = new Date(),
): boolean {
  const start = new Date(event.startAt);
  if (Number.isNaN(start.getTime())) {
    return false;
  }
  const end = event.endAt ? new Date(event.endAt) : start;
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const effectiveEnd = Number.isNaN(end.getTime()) || end < start ? start : end;
  return start < dayEnd && effectiveEnd >= dayStart;
}
