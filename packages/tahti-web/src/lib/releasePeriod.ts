const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const RANGE =
  /^(\d{1,2})(?:\s+([A-Z][a-z]{2}))?\s*–\s*(\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{4})$/;
const UP_TO = /^Up to (\d{1,2})\s+([A-Z][a-z]{2})\s+(\d{4})$/;
const FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};

export type ReleasePeriod =
  { kind: 'range'; text: string } | { kind: 'upTo'; text: string };

export function formatReleasePeriod(
  period: string,
  localeTag: string,
): ReleasePeriod | null {
  const range = RANGE.exec(period);
  const formatter = new Intl.DateTimeFormat(localeTag, FORMAT);
  if (range) {
    const [, startDay, startMonth, endDay, endMonth, year] = range;
    const endIndex = MONTHS.indexOf(endMonth);
    const startIndex = startMonth ? MONTHS.indexOf(startMonth) : endIndex;
    if (endIndex < 0 || startIndex < 0) {
      return null;
    }
    const endYear = Number(year);
    const startYear = startIndex > endIndex ? endYear - 1 : endYear;
    const start = new Date(startYear, startIndex, Number(startDay));
    const end = new Date(endYear, endIndex, Number(endDay));
    return { kind: 'range', text: formatter.formatRange(start, end) };
  }
  const upTo = UP_TO.exec(period);
  if (upTo) {
    const index = MONTHS.indexOf(upTo[2]);
    if (index < 0) {
      return null;
    }
    return {
      kind: 'upTo',
      text: formatter.format(new Date(Number(upTo[3]), index, Number(upTo[1]))),
    };
  }
  return null;
}
