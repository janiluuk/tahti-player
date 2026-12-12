import { describe, expect, it } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { radioStationName } from './radioStationName';

const station = (patch: Partial<TahtiPlayable>): TahtiPlayable =>
  ({
    id: 'radio-widget:yle-x',
    kind: 'radio',
    title: 'YleX',
    artist: 'Finnish · Pop',
    streamUrl: 'https://example.com/stream',
    ...patch,
  }) as TahtiPlayable;

describe('radioStationName', () => {
  it('uses the title for catalog and saved stations', () => {
    expect(radioStationName(station({}))).toBe('YleX');
    expect(
      radioStationName(
        station({ id: 'radio:abc', title: 'Kaiku', artist: 'FI' }),
      ),
    ).toBe('Kaiku');
  });

  it('uses the artist for presets and own stations, whose title is the song', () => {
    expect(
      radioStationName(
        station({
          id: 'radio-preset:p1',
          title: 'Song – Artist',
          artist: 'Radio Helsinki',
        }),
      ),
    ).toBe('Radio Helsinki');
    expect(
      radioStationName(
        station({ id: 'radio:my-9', title: 'x', artist: 'My FM' }),
      ),
    ).toBe('My FM');
  });

  it('is null without a name', () => {
    expect(radioStationName(station({ title: '  ' }))).toBeNull();
  });
});
