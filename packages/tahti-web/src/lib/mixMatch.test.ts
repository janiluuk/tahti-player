import { describe, expect, it } from 'vitest';

import { bpmLikeness, keyRelation } from './mixMatch';

describe('keyRelation', () => {
  it('names harmonic neighbours on the Camelot wheel', () => {
    expect(keyRelation('8A', '8A')).toBe('same');
    expect(keyRelation('8A', '9A')).toBe('up');
    expect(keyRelation('8A', '7A')).toBe('down');
    expect(keyRelation('8A', '8B')).toBe('relative');
    expect(keyRelation('Am', 'C')).toBe('relative');
    expect(keyRelation('8A', '2B')).toBeNull();
    expect(keyRelation(null, '8A')).toBeNull();
    expect(keyRelation('8A', 'atonal')).toBeNull();
  });
});

describe('bpmLikeness', () => {
  it('grades tempo against the tolerance', () => {
    expect(bpmLikeness(124, 126, 6, true)).toBe('match');
    expect(bpmLikeness(124, 135, 6, true)).toBe('near');
    expect(bpmLikeness(124, 160, 6, true)).toBe('far');
    expect(bpmLikeness(null, 120, 6, true)).toBeNull();
  });

  it('counts half and double tempo only when asked', () => {
    expect(bpmLikeness(70, 140, 6, true)).toBe('match');
    expect(bpmLikeness(70, 140, 6, false)).toBe('far');
  });
});
