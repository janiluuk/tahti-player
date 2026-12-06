import { describe, expect, it } from 'vitest';

import type { AdminAddon } from './admin-addons';
import { mergeRegistryWithAddons } from './admin-registry-plugins';

const addon = (slug: string, version: string): AdminAddon => ({
  id: `addon-${slug}`,
  slug,
  scope: 'LISTENER',
  status: 'APPROVED',
  name: slug,
  description: '',
  authorName: 'Tahti',
  categories: ['social'],
  iconUrl: null,
  currentVersion: version,
  bundleSizeBytes: 1,
  moderationNote: null,
  defaultConfigJson: null,
  enabledByDefault: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('mergeRegistryWithAddons', () => {
  it('marks catalog-only rows as listed', () => {
    const rows = mergeRegistryWithAddons(
      [
        {
          id: 'nuclear-youtube',
          name: 'YouTube',
          version: '1.0.0',
          category: 'stream',
          downloadUrl: null,
        },
      ],
      [],
    );
    expect(rows).toEqual([
      expect.objectContaining({
        id: 'nuclear-youtube',
        status: 'listed',
        moderationStatus: null,
      }),
    ]);
  });

  it('flags an update when the catalog version is newer', () => {
    const rows = mergeRegistryWithAddons(
      [
        {
          id: 'random-artist-week',
          name: 'Artist of the week',
          version: '1.1.0',
          category: 'widget',
          downloadUrl: null,
        },
      ],
      [addon('random-artist-week', '1.0.0')],
    );
    expect(rows[0]).toMatchObject({
      status: 'update available',
      installedVersion: '1.0.0',
      moderationStatus: 'APPROVED',
    });
  });

  it('keeps installed add-ons missing from the catalog as unknown', () => {
    const rows = mergeRegistryWithAddons([], [addon('channel-stats', '1.2.0')]);
    expect(rows).toEqual([
      expect.objectContaining({
        id: 'channel-stats',
        status: 'unknown',
        installedVersion: '1.2.0',
      }),
    ]);
  });
});
