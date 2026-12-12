import { describe, expect, it } from 'vitest';

import { socialLinksForPreview } from './linkPageSocials';

describe('socialLinksForPreview', () => {
  it('returns an empty array for null or undefined input', () => {
    expect(socialLinksForPreview(null)).toEqual([]);
    expect(socialLinksForPreview(undefined)).toEqual([]);
  });

  it('returns known socials in canonical order with trimmed URLs and ignores blank or unknown keys', () => {
    const result = socialLinksForPreview({
      discord: '  https://discord.gg/tahti  ',
      website: 'https://tahti.live',
      hearthisAt: 'https://hearthis.at/dj',
      instagram: '   ',
      unknownKey: 'https://ignored.example',
    });

    expect(result).toEqual([
      {
        key: 'website',
        label: 'Website',
        url: 'https://tahti.live',
        source: 'profile',
      },
      {
        key: 'hearthisAt',
        label: 'hearthis.at',
        url: 'https://hearthis.at/dj',
        source: 'profile',
      },
      {
        key: 'discord',
        label: 'Discord',
        url: 'https://discord.gg/tahti',
        source: 'profile',
      },
    ]);
  });
});
