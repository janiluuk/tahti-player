import { describe, expect, it } from 'vitest';

import { barLines, formatCuePosition } from './hotCues';

describe('DJ cue fixtures (next-50i)', () => {
  it('formats cue positions for fixture tracks', () => {
    expect(formatCuePosition(0)).toBe('0:00.000');
    expect(formatCuePosition(65.5)).toBe('1:05.500');
  });

  it('builds bar lines from first beat, bpm and duration', () => {
    const lines = barLines(0.5, 120, 32);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines[0]).toBeGreaterThanOrEqual(0);
  });
});
