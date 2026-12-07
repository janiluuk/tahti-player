import { describe, expect, it } from 'vitest';

import { formatReleasePeriod } from './releasePeriod';

describe('formatReleasePeriod', () => {
  it('spells the cycle out in Finnish', () => {
    expect(formatReleasePeriod('23 Nov – 6 Dec 2026', 'fi-FI')?.text).toMatch(
      /23\. marraskuuta.*6\. joulukuuta 2026/,
    );
    expect(formatReleasePeriod('7–20 Oct 2026', 'fi-FI')?.text).toMatch(
      /lokakuuta 2026/,
    );
  });

  it('spells the cycle out in English without numeric dates', () => {
    const text = formatReleasePeriod('7 – 20 Dec 2026', 'en-US')?.text ?? '';
    expect(text).toMatch(/December/);
    expect(text).not.toMatch(/\d+\/\d+/);
  });

  it('crosses a year boundary', () => {
    const text =
      formatReleasePeriod('22 Dec – 4 Jan 2027', 'en-GB')?.text ?? '';
    expect(text).toMatch(/2026/);
    expect(text).toMatch(/2027/);
  });

  it('keeps the first cycle as an end date', () => {
    expect(formatReleasePeriod('Up to 3 Sep 2026', 'fi-FI')).toEqual({
      kind: 'upTo',
      text: '3. syyskuuta 2026',
    });
  });

  it('gives up on an unknown shape', () => {
    expect(formatReleasePeriod('Autumn 2026', 'fi-FI')).toBeNull();
  });
});
