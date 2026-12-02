import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  MediaArtworkRenditionProvider,
  renditionSrcSet,
} from '../MediaArtwork';
import { BackdropImage } from './BackdropImage';

const renditionFor = (src: string, width: number) =>
  src.startsWith('https://media.example/') ? `${src}.w${width}.webp` : null;

describe('renditionSrcSet', () => {
  it('lists both copies and the original as the widest candidate', () => {
    expect(renditionSrcSet('https://media.example/b.jpg', renditionFor)).toBe(
      'https://media.example/b.jpg.w640.webp 640w, ' +
        'https://media.example/b.jpg.w1280.webp 1280w, ' +
        'https://media.example/b.jpg 4096w',
    );
  });

  it('is null for a URL without copies', () => {
    expect(renditionSrcSet('https://other.example/b.jpg', renditionFor)).toBe(
      null,
    );
  });
});

describe('BackdropImage', () => {
  afterEach(cleanup);

  const renderWith = (src: string) =>
    render(
      <MediaArtworkRenditionProvider value={renditionFor}>
        <BackdropImage src={src} data-testid="backdrop" />
      </MediaArtworkRenditionProvider>,
    );

  it('offers the copies through srcSet', () => {
    renderWith('https://media.example/b.jpg');
    const img = screen.getByTestId('backdrop');
    expect(img).toHaveAttribute('src', 'https://media.example/b.jpg');
    expect(img.getAttribute('srcset')).toContain('b.jpg.w1280.webp 1280w');
    expect(img).toHaveAttribute('sizes', '100vw');
  });

  it('drops the copies when one fails, then hides a broken original', () => {
    renderWith('https://media.example/b.jpg');
    fireEvent.error(screen.getByTestId('backdrop'));
    const img = screen.getByTestId('backdrop');
    expect(img).not.toHaveAttribute('srcset');
    expect(img).toHaveAttribute('src', 'https://media.example/b.jpg');
    fireEvent.error(img);
    expect(screen.queryByTestId('backdrop')).toBeNull();
  });

  it('loads other hosts as they are', () => {
    renderWith('https://other.example/b.jpg');
    expect(screen.getByTestId('backdrop')).not.toHaveAttribute('srcset');
  });
});
