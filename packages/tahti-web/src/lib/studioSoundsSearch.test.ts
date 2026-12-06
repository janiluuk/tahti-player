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
      status: undefined,
      visibility: undefined,
      pinned: undefined,
    });
  });

  it('keeps status, visibility and pinned when valid', () => {
    expect(
      parseStudioSoundsSearch({
        status: 'READY',
        visibility: 'public',
        pinned: 'pinned',
      }),
    ).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: undefined,
      genre: undefined,
      status: 'READY',
      visibility: 'public',
      pinned: 'pinned',
    });
  });

  it('drops blank q and genre and unknown filter tokens', () => {
    expect(
      parseStudioSoundsSearch({
        q: '  ',
        genre: '',
        status: 'NOPE',
        visibility: 'friends',
        pinned: 'maybe',
      }),
    ).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: undefined,
      genre: undefined,
      status: undefined,
      visibility: undefined,
      pinned: undefined,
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
        status: 'ALL',
        visibility: 'ALL',
        pinned: 'ALL',
      }),
    ).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: 'night',
      genre: undefined,
      status: undefined,
      visibility: undefined,
      pinned: undefined,
    });
  });

  it('keeps non-default status, visibility and pinned', () => {
    expect(
      studioSoundsSearchFromFilters({
        status: 'ERROR',
        visibility: 'private',
        pinned: 'unpinned',
      }),
    ).toEqual({
      contentType: undefined,
      folder: undefined,
      tab: undefined,
      q: undefined,
      genre: undefined,
      status: 'ERROR',
      visibility: 'private',
      pinned: 'unpinned',
    });
  });
});
