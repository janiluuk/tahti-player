import { describe, expect, it } from 'vitest';

import { autoTrimCuts } from './autoTrimCuts';

describe('autoTrimCuts', () => {
  it('returns empty cuts for empty peaks or non-positive duration', () => {
    expect(autoTrimCuts([], 10)).toEqual([]);
    expect(autoTrimCuts([0, 0.5, 0], 0)).toEqual([]);
    expect(autoTrimCuts([0, 0.5, 0], -5)).toEqual([]);
  });

  it('trims leading and trailing near-silence above the 0.5s minimum', () => {
    const peaks = [0.01, 0.05, 0.2, 0.8, 0.5, 0.04, 0.02, 0.01];
    const cuts = autoTrimCuts(peaks, 8);
    expect(cuts).toEqual([
      { start: 0, end: 2 },
      { start: 5, end: 8 },
    ]);
  });

  it('ignores leading or trailing silence shorter than 0.5 seconds', () => {
    const peaks = [0.01, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.01];
    const cuts = autoTrimCuts(peaks, 2);
    expect(cuts).toEqual([]);
  });

  it('returns no cuts when all peaks are at or above threshold', () => {
    const peaks = [0.06, 0.2, 0.9, 0.06];
    expect(autoTrimCuts(peaks, 10)).toEqual([]);
  });

  it('only emits leading cut when only the start is silent', () => {
    const peaks = [0, 0, 0.5, 0.5];
    expect(autoTrimCuts(peaks, 4)).toEqual([{ start: 0, end: 2 }]);
  });

  it('only emits trailing cut when only the end is silent', () => {
    const peaks = [0.5, 0.5, 0, 0];
    expect(autoTrimCuts(peaks, 4)).toEqual([{ start: 2, end: 4 }]);
  });
});
