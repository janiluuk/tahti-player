// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { applyLocale } from './locale';
import {
  canonicalUrlFor,
  DEFAULT_OG_IMAGE,
  metadataForPath,
  musicGroupJsonLd,
  musicRecordingJsonLd,
  playbackDocumentTitle,
  setPlaybackDocumentTitle,
  syncDocumentMetadata,
} from './seo';

describe('metadataForPath', () => {
  it.each([
    ['/channel/night-radio', 'Night Radio live on Tahti'],
    ['/c/night-radio', 'Night Radio live on Tahti'],
    ['/u/mart-saar', 'Mart Saar on Tahti'],
    ['/u/mart-saar/c/late-nights', 'Late Nights by Mart Saar on Tahti'],
    ['/v/tavastia', 'Tavastia on Tahti'],
    ['/r/summer-release', 'Summer Release on Tahti'],
    ['/t/cmtrack123', 'Track on Tahti'],
    ['/radio', 'Tahti Radio'],
    ['/studio', 'Studio · Tahti'],
    ['/studio/go-live', 'Broadcast · Studio · Tahti'],
    ['/studio/releases/abc/edit', 'Releases · Studio · Tahti'],
    ['/admin/content-reports', 'Content reports · Admin · Tahti'],
    ['/library', 'Library · Tahti'],
    ['/studio/sounds', 'Sounds · Studio · Tahti'],
    ['/library/media', 'Media · Library · Tahti'],
    ['/library/files', 'Files · Library · Tahti'],
    ['/library/following', 'Following · Library · Tahti'],
    // Redirect-only bookmark; catalog lives at /studio/collections.
    ['/library/collections', 'Collections · Library · Tahti'],
    ['/discover', 'Discover · Tahti'],
    ['/governance/members', 'Member directory · Tahti'],
    ['/governance/motions/m1', 'Governance · Tahti'],
    ['/listen/history', 'History · Tahti'],
    ['/settings', 'Settings · Tahti'],
    ['/about', 'About · Tahti'],
    ['/what-is-it', 'What is Tahti · Tahti'],
    ['/what-is-it/why', 'Why Tahti exists · Tahti'],
    ['/how-it-works', 'How it works · Tahti'],
    ['/for-artists', 'For artists · Tahti'],
    ['/terms', 'Terms of service · Tahti'],
    ['/privacy', 'Privacy policy · Tahti'],
    ['/agpl', 'Source code & AGPL licence · Tahti'],
    ['/subscribe/liis-kask', 'Subscribe to Liis Kask · Tahti'],
    ['/subscribe', 'Subscribe · Tahti'],
    ['/newsletter/confirmed', 'Newsletter · Tahti'],
    ['/moderate/night-drive', 'Night Drive: chat moderation · Tahti'],
    ['/moderate', 'Chat moderation · Tahti'],
    ['/jam/abc123', 'Jam · Tahti'],
  ])('provides route-aware metadata for %s', (path, title) => {
    expect(metadataForPath(path).title).toBe(title);
  });

  it('titles pages and Studio sections in Finnish when the language is Finnish', async () => {
    await applyLocale('fi_FI');
    try {
      expect(metadataForPath('/discover').title).toBe('Löydä · Tahti');
      expect(metadataForPath('/terms').title).toBe('Käyttöehdot · Tahti');
      expect(metadataForPath('/studio/go-live').title).toBe(
        'Striimaus · Studio · Tahti',
      );
      expect(metadataForPath('/studio/releases/abc/edit').title).toBe(
        'Julkaisut · Studio · Tahti',
      );
      expect(metadataForPath('/admin').title).toBe('Ylläpito · Tahti');
      expect(metadataForPath('/admin/top-lists').title).toBe(
        'Huippulistat · Ylläpito · Tahti',
      );
      expect(metadataForPath('/library/collections').title).toBe(
        'Kokoelmat · Kirjasto · Tahti',
      );
      expect(metadataForPath('/u/aino-k').title).toBe('Aino K Tahdissa');
      expect(metadataForPath('/c/night-shift').description).toBe(
        'Kuuntele kanavan Night Shift livelähetystä, arkistoa ja ohjelmaa Tahdissa.',
      );
      expect(metadataForPath('/').title).toBe(
        'Tahti · Itsenäistä musiikkia, livenä',
      );
    } finally {
      await applyLocale('en_US');
    }
  });

  it('names the notifications page', () => {
    expect(metadataForPath('/notifications').title).toContain('Notifications');
  });

  it('does not mistake a longer first segment for a known page', () => {
    expect(metadataForPath('/helpers').title).toBe(
      'Tahti · Independent music, live',
    );
  });

  it('uses the listen metadata for unknown routes', () => {
    expect(metadataForPath('/unknown')).toEqual({
      title: 'Tahti · Independent music, live',
      description:
        'Listen to independent artists, live channels, radio, and lossless releases on Tahti.',
    });
  });
});

describe('playbackDocumentTitle', () => {
  it('names what is on and who plays it', () => {
    expect(playbackDocumentTitle('Aamulähetys · Juontaja', 'YleX')).toBe(
      '▶ Aamulähetys · Juontaja — YleX · Tahti',
    );
  });

  it('says a station name once when nothing more is known', () => {
    expect(playbackDocumentTitle('YleX', 'YleX')).toBe('▶ YleX · Tahti');
  });
});

describe('syncDocumentMetadata / setPlaybackDocumentTitle', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="description" content="" />
      <meta property="og:title" content="" />
      <meta property="og:description" content="" />
      <meta property="og:url" content="" />
      <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="" />
      <meta name="twitter:description" content="" />
      <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
      <link rel="canonical" href="" />
    `;
  });

  function ogImage(): string | null {
    return (
      document.head
        .querySelector('meta[property="og:image"]')
        ?.getAttribute('content') ?? null
    );
  }

  function namedMeta(name: string): string | null {
    return (
      document.head
        .querySelector(`meta[name="${name}"]`)
        ?.getAttribute('content') ?? null
    );
  }

  it('applies the slug-guessed metadata with no overrides', () => {
    syncDocumentMetadata('/channel/night-radio');
    expect(document.title).toBe('Night Radio live on Tahti');
    expect(ogImage()).toBe(DEFAULT_OG_IMAGE);
    expect(namedMeta('twitter:image')).toBe(DEFAULT_OG_IMAGE);
    expect(namedMeta('robots')).toBe('index,follow');
  });

  it('overrides the slug guess with real data once it is available', () => {
    syncDocumentMetadata('/channel/night-radio', {
      title: 'Real Channel Name live on Tahti',
      description: 'A real bio.',
      image: 'https://cdn.tahti.live/avatar.jpg',
    });
    expect(document.title).toBe('Real Channel Name live on Tahti');
    expect(
      document.head
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toBe('A real bio.');
    expect(ogImage()).toBe('https://cdn.tahti.live/avatar.jpg');
    expect(namedMeta('twitter:title')).toBe('Real Channel Name live on Tahti');
    expect(namedMeta('twitter:image')).toBe(
      'https://cdn.tahti.live/avatar.jpg',
    );
  });

  it('marks private Studio and Settings routes noindex', () => {
    syncDocumentMetadata('/studio/sounds');
    expect(namedMeta('robots')).toBe('noindex,nofollow');
    syncDocumentMetadata('/settings/account');
    expect(namedMeta('robots')).toBe('noindex,nofollow');
  });

  it('keeps the playback title while a page syncs its own metadata', () => {
    setPlaybackDocumentTitle('▶ Aamu — YleX · Tahti');
    syncDocumentMetadata('/channel/night-radio', {
      title: 'Real Channel Name live on Tahti',
      image: 'https://cdn.tahti.live/avatar.jpg',
    });
    expect(document.title).toBe('▶ Aamu — YleX · Tahti');
    expect(ogImage()).toBe('https://cdn.tahti.live/avatar.jpg');
    setPlaybackDocumentTitle(null);
    expect(document.title).toBe('Real Channel Name live on Tahti');
  });

  it('writes MusicRecording JSON-LD and clears it on the next sync without one', () => {
    syncDocumentMetadata('/t/track-1', {
      title: 'Aurora by Yaniho on Tahti',
      description: 'Listen to Aurora by Yaniho on Tahti.',
      image: 'https://cdn.tahti.live/banner.jpg',
      jsonLd: musicRecordingJsonLd({
        name: 'Aurora',
        url: 'https://app.tahti.live/t/track-1',
        description: 'Listen to Aurora by Yaniho on Tahti.',
        artistName: 'Yaniho',
        artistUrl: 'https://yaniho.tahti.live',
        image: 'https://cdn.tahti.live/banner.jpg',
      }),
    });
    const script = document.getElementById('tahti-json-ld');
    expect(script?.getAttribute('type')).toBe('application/ld+json');
    expect(script?.textContent).toContain('"@type":"MusicRecording"');
    expect(script?.textContent).toContain('"name":"Aurora"');
    syncDocumentMetadata('/discover');
    expect(document.getElementById('tahti-json-ld')).toBeNull();
  });

  it('builds MusicGroup JSON-LD for artist pages', () => {
    expect(
      musicGroupJsonLd({
        name: 'Yaniho',
        url: 'https://yaniho.tahti.live',
        description: 'Explore Yaniho on Tahti.',
        image: 'https://cdn.tahti.live/avatar.webp',
      }),
    ).toMatchObject({
      '@type': 'MusicGroup',
      name: 'Yaniho',
      image: 'https://cdn.tahti.live/avatar.webp',
    });
  });
});

describe('metadataForPath radio description in Finnish', () => {
  it('translates the Radio description', async () => {
    await applyLocale('fi_FI');
    try {
      expect(metadataForPath('/radio').description).toBe(
        'Kuuntele osuuskunnan Tahti Radio -lähetystä ja katso ohjelma-aikataulu.',
      );
    } finally {
      await applyLocale('en_US');
    }
  });
});

describe('canonicalUrlFor', () => {
  const apex = { origin: 'https://tahti.live', hostname: 'tahti.live' };

  it('points an artist profile on tahti.live at the artist subdomain', () => {
    expect(canonicalUrlFor('/u/Anna-Virtanen', apex)).toBe(
      'https://anna-virtanen.tahti.live/',
    );
    expect(
      canonicalUrlFor('/u/anna/', {
        origin: 'https://www.tahti.live',
        hostname: 'www.tahti.live',
      }),
    ).toBe('https://anna.tahti.live/');
  });

  it('keeps every other page, and other hosts, on their own address', () => {
    expect(canonicalUrlFor('/u/anna/c/set', apex)).toBe(
      'https://tahti.live/u/anna/c/set',
    );
    expect(canonicalUrlFor('/discover', apex)).toBe(
      'https://tahti.live/discover',
    );
    expect(
      canonicalUrlFor('/u/anna', {
        origin: 'https://beta.tahti.live',
        hostname: 'beta.tahti.live',
      }),
    ).toBe('https://beta.tahti.live/u/anna');
  });
});
