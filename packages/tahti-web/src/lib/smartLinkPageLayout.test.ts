import { describe, expect, it } from 'vitest';

import {
  isBetaArtistDisplayName,
  SMART_LINK_PAGE_LAYOUT_IDS,
  smartLinkPageLookFor,
} from './smartLinkPageLayout';

describe('smartLinkPageLayout', () => {
  it('detects the [BETA] display-name marker', () => {
    expect(isBetaArtistDisplayName('Minh Nguyen [BETA]')).toBe(true);
    expect(isBetaArtistDisplayName('Northern Lights')).toBe(false);
  });

  it('gives non-beta releases the wide split layout', () => {
    expect(
      smartLinkPageLookFor({
        releaseId: 'cmsysdskr00e7sg6bwwgj087q',
        artistDisplayName: 'Northern Lights',
      }).id,
    ).toBe('split');
  });

  it('rotates layouts across beta releases', () => {
    const ids = new Set(
      [
        'release-a',
        'release-b',
        'release-c',
        'release-d',
        'release-e',
        'release-f',
        'release-g',
        'release-h',
      ].map(
        (releaseId) =>
          smartLinkPageLookFor({
            releaseId,
            artistDisplayName: 'Minh Nguyen [BETA]',
          }).id,
      ),
    );
    expect(ids.size).toBeGreaterThan(1);
    for (const id of ids) {
      expect(SMART_LINK_PAGE_LAYOUT_IDS).toContain(id);
    }
  });

  it('honours an explicit layout override', () => {
    expect(
      smartLinkPageLookFor({
        releaseId: 'x',
        artistDisplayName: 'Minh Nguyen [BETA]',
        layoutId: 'immersive',
      }).id,
    ).toBe('immersive');
  });
});
