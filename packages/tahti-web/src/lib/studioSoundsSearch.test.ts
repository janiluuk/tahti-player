import { describe, expect, it } from 'vitest';

import {
  parseStudioSoundsSearch,
  studioSoundsSearchFromFilters,
} from './studioSoundsSearch';

describe('parseStudioSoundsSearch', () => {
  it('keeps q and genre when set', () => {
    expect(
      parseStudioSoundsSearch({
        contentType: 'DJ_SET',
        q: ' aurora ',
        genre: 'ambient',
      }),
    ).toEqual({
      contentType: 'DJ_SET',
      folder: undefined,
      tab: undefined,
      q: 'aurora',
      genre: 'ambient',
    });
  });

  it('drops blank q and genre', () => {
    expect(parseStudioSoundsSearch({ q: '  ', genre: '' })).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: undefined,
      genre: undefined,
    });
  });
});

describe('studioSoundsSearchFromFilters', () => {
  it('omits ALL content type and empty strings', () => {
    expect(
      studioSoundsSearchFromFilters({
        contentType: 'ALL',
        q: 'night',
        genre: '',
      }),
    ).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: 'night',
      genre: undefined,
    });
  });
});
