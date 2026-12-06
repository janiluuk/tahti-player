import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BackdropVideo } from './BackdropVideo';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  usePrefersReducedMotion: () => motion.reduced,
}));
vi.mock('./visuals/VideoEffectCanvas', () => ({
  VideoEffectCanvas: ({ effect }: { effect: { id: string } }) => (
    <div data-testid="video-effect" data-effect={effect.id} />
  ),
}));

const UPLOAD = 'https://cdn.tahti.live/tahti/channel-backdrops/me/loop.mp4';
const EFFECT = {
  id: 'MOSAIC' as const,
  intensity: 1,
  speed: 1,
  audioReactive: true,
};

afterEach(() => {
  cleanup();
  motion.reduced = false;
});

describe('BackdropVideo', () => {
  it('plays a transcoded copy first, with the upload as the last source', () => {
    const { container } = render(<BackdropVideo src={UPLOAD} />);
    const video = container.querySelector('video')!;
    const sources = [...video.querySelectorAll('source')].map((source) =>
      source.getAttribute('src'),
    );
    expect(sources[0]).toMatch(/\.h(720|1080)\.mp4$/);
    expect(sources.at(-1)).toBe(UPLOAD);
    expect(video).toHaveAttribute('poster', `${UPLOAD}.poster.jpg`);
    expect(video.muted).toBe(true);
    expect(screen.queryByTestId('video-effect')).toBeNull();
  });

  it('draws the chosen effect over an uploaded video', () => {
    render(<BackdropVideo src={UPLOAD} effect={EFFECT} />);
    expect(screen.getByTestId('video-effect')).toHaveAttribute(
      'data-effect',
      'MOSAIC',
    );
  });

  it('skips the effect for other hosts and for reduced motion', () => {
    const { rerender } = render(
      <BackdropVideo src="https://videos.example/loop.mp4" effect={EFFECT} />,
    );
    expect(screen.queryByTestId('video-effect')).toBeNull();

    motion.reduced = true;
    rerender(<BackdropVideo src={UPLOAD} effect={EFFECT} />);
    expect(screen.queryByTestId('video-effect')).toBeNull();
  });

  it('holds on the poster under reduced motion', () => {
    motion.reduced = true;
    const { container } = render(
      <BackdropVideo src={UPLOAD} effect={EFFECT} data-testid="backdrop" />,
    );
    expect(screen.getByTestId('backdrop')).toHaveAttribute(
      'data-reduced-motion',
      'true',
    );
    const video = container.querySelector('video')!;
    expect(video.autoplay).toBe(false);
    expect(video.loop).toBe(false);
    expect(video).toHaveAttribute('preload', 'metadata');
  });
});
