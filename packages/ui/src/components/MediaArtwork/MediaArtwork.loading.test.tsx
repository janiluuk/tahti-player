import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MediaArtwork, MediaArtworkDefaultProvider } from './MediaArtwork';

describe('MediaArtwork loadingPlaceholder', () => {
  it('shows the loading placeholder while the image loads', () => {
    render(
      <MediaArtwork
        src="https://media.example/cover.jpg"
        loadingPlaceholder={<span data-testid="loading-shimmer" />}
      />,
    );
    expect(screen.getByTestId('loading-shimmer')).toBeInTheDocument();
  });

  it('keeps the default artwork when there is no image', () => {
    const { container } = render(
      <MediaArtworkDefaultProvider value={() => '/default.webp'}>
        <MediaArtwork
          seed="evt-1"
          loadingPlaceholder={<span data-testid="loading-shimmer" />}
        />
      </MediaArtworkDefaultProvider>,
    );
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      '/default.webp',
    );
  });
});
