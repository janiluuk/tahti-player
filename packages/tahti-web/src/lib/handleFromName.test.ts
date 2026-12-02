import { describe, expect, it } from 'vitest';

import { handleFromName, sanitizeHandleInput } from './handleFromName';

describe('handleFromName', () => {
  it.each([
    ['Äänitys', 'aanitys'],
    ['Ääniwalli', 'aaniwalli'],
    ['Aurora Unit', 'aurora-unit'],
    ['  Café  Ølsen! ', 'cafe-lsen'],
    ['🎵🎶', ''],
    ['a'.repeat(40), 'a'.repeat(32)],
  ])('%j -> %j', (name, handle) => {
    expect(handleFromName(name)).toBe(handle);
  });
});

describe('sanitizeHandleInput', () => {
  it('folds accents, turns spaces into hyphens and drops the rest', () => {
    expect(sanitizeHandleInput('Ää Ni$ys-')).toBe('aa-niys-');
  });
});
