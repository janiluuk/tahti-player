import { describe, expect, it } from 'vitest';

import {
  isExcludedFromTahtiSelects,
  selectsChannelTracks,
  type SelectsGalleryTrack,
} from './tahtiSelectsTracks';

const PICK = {
  soundId: 's1',
  title: 'Dominator',
  artistName: 'EANP',
  artistUsername: null,
  channelSlug: 'anna-virtanen-fi',
  bannerUrl: null,
  durationSec: 200,
  audioUrl: 'https://cdn.example/s1.mp3',
  peaks: [1, 2],
} satisfies SelectsGalleryTrack;

describe('Tahti Selects track list', () => {
  it('recognises Yaniho by username, channel or display name', () => {
    expect(isExcludedFromTahtiSelects({ artistUsername: 'Yaniho' })).toBe(true);
    expect(isExcludedFromTahtiSelects({ channelSlug: 'yaniho' })).toBe(true);
    expect(isExcludedFromTahtiSelects({ artistName: 'yaniho' })).toBe(true);
    expect(isExcludedFromTahtiSelects({ artistName: 'EANP' })).toBe(false);
  });

  it('adds curated picks after the channel tracks and leaves Yaniho out', () => {
    const added = selectsChannelTracks(
      [{ id: 'owned' }],
      [
        PICK,
        { ...PICK, soundId: 'owned', title: 'Already here' },
        {
          ...PICK,
          soundId: 'yaniho-track',
          title: 'Hysterizer',
          artistName: 'Yaniho',
          artistUsername: 'yaniho',
          channelSlug: 'yaniho',
        },
        { ...PICK, soundId: 'silent', audioUrl: null },
      ],
    );
    expect(added).toEqual([
      {
        id: 's1',
        title: 'Dominator',
        artistName: 'EANP',
        durationSec: 200,
        bannerUrl: null,
        audioUrl: 'https://cdn.example/s1.mp3',
        peaks: [1, 2],
        channelSlug: 'anna-virtanen-fi',
      },
    ]);
  });
});
