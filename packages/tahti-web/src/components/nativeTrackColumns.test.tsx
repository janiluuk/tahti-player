import { describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import type { NativeLibraryTrack } from '../lib/nativeLibrary';
import { NATIVE_TRACK_COLUMNS, toNativeSort } from './nativeTrackColumns';

const skips = NATIVE_TRACK_COLUMNS.find((column) => column.id === 'skips');

describe('Skips column', () => {
  it('is sortable, right-aligned and hidden until chosen', () => {
    expect(skips).toMatchObject({
      header: 'Skips',
      sortable: true,
      align: 'right',
      hiddenByDefault: true,
    });
  });

  it('shows the count, or a dash when never skipped', () => {
    const render = (skipCount: number) =>
      skips?.render({ skipCount } as NativeLibraryTrack);
    expect(render(3)).toBe(3);
    expect(render(0)).toBe('—');
  });

  it('sorts natively by skip count', () => {
    expect(toNativeSort({ columnId: 'skips', descending: true })).toEqual({
      column: 'skips',
      descending: true,
    });
  });
});

describe('Composer column', () => {
  const composer = NATIVE_TRACK_COLUMNS.find(
    (column) => column.id === 'composer',
  );

  it('is sortable and hidden until chosen, with a dash when blank', () => {
    expect(composer).toMatchObject({
      header: 'Composer',
      sortable: true,
      hiddenByDefault: true,
    });
    expect(
      composer?.render({ composer: 'Erik Satie' } as NativeLibraryTrack),
    ).toBe('Erik Satie');
    expect(composer?.render({ composer: '' } as NativeLibraryTrack)).toBe('—');
    expect(composer?.render({} as NativeLibraryTrack)).toBe('—');
  });

  it('sorts natively by composer', () => {
    expect(toNativeSort({ columnId: 'composer', descending: false })).toEqual({
      column: 'composer',
      descending: false,
    });
  });
});

describe('column headers', () => {
  it('follow the app language', async () => {
    const title = NATIVE_TRACK_COLUMNS.find((column) => column.id === 'title');
    await i18n.changeLanguage('fi_FI');
    try {
      expect(title?.header).toBe('Nimi');
      expect(skips?.header).toBe('Ohitukset');
    } finally {
      await i18n.changeLanguage('en_US');
    }
    expect(title?.header).toBe('Title');
  });
});
