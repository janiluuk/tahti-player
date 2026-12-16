import { describe, expect, it } from 'vitest';

import { isEventOnDay } from './eventOnDay';

const day = new Date(2030, 4, 4, 12, 0);

function at(d: number, h: number, m = 0) {
  return new Date(2030, 4, d, h, m).toISOString();
}

describe('isEventOnDay', () => {
  it('counts an event starting later today', () => {
    expect(isEventOnDay({ startAt: at(4, 21) }, day)).toBe(true);
  });

  it('counts an event that started earlier today', () => {
    expect(isEventOnDay({ startAt: at(4, 0, 30) }, day)).toBe(true);
  });

  it('leaves out tomorrow and yesterday', () => {
    expect(isEventOnDay({ startAt: at(5, 0, 0) }, day)).toBe(false);
    expect(isEventOnDay({ startAt: at(3, 23, 59) }, day)).toBe(false);
  });

  it('counts a festival that started yesterday and runs into today', () => {
    expect(isEventOnDay({ startAt: at(3, 18), endAt: at(4, 2) }, day)).toBe(
      true,
    );
  });

  it('leaves out an event that ended before today', () => {
    expect(isEventOnDay({ startAt: at(2, 18), endAt: at(3, 23) }, day)).toBe(
      false,
    );
  });

  it('ignores an end before the start and a broken date', () => {
    expect(isEventOnDay({ startAt: at(4, 20), endAt: at(1, 1) }, day)).toBe(
      true,
    );
    expect(isEventOnDay({ startAt: 'not a date' }, day)).toBe(false);
  });
});
