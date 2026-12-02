import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MediaArtworkRenditionProvider } from '@tahti-player/ui';

import { MEDIA_ORIGIN, mediaArtworkRendition } from '../lib/imageRenditions';
import { EntitySocialHeader } from './EntitySocialHeader';

vi.mock('./ChannelVisualizer', () => ({ ChannelVisualizer: () => null }));

const renderWith = (backdropUrl: string) =>
  render(
    <MediaArtworkRenditionProvider value={mediaArtworkRendition}>
      <EntitySocialHeader title="Selector" backdropUrl={backdropUrl} />
    </MediaArtworkRenditionProvider>,
  );

describe('EntitySocialHeader backdrop', () => {
  it('loads a server copy of a stored banner', () => {
    const url = `${MEDIA_ORIGIN}/backdrops/selector/b.jpg`;
    const { container } = renderWith(url);
    const img = container.querySelector(`img[src="${url}"]`);
    expect(img?.getAttribute('srcset')).toContain(`${url}.w640.webp 640w`);
    expect(img?.getAttribute('srcset')).toContain(`${url} 4096w`);
  });

  it('loads a banner on another host as it is', () => {
    const url = 'https://images.example/b.jpg';
    const { container } = renderWith(url);
    const img = container.querySelector(`img[src="${url}"]`);
    expect(img).not.toBeNull();
    expect(img?.hasAttribute('srcset')).toBe(false);
  });
});
