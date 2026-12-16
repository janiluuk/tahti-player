import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setBackdropFrameVerdict } from '../lib/backdropMotion';
import type { VisualizerScheme } from '../plugins/visualizers/types';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { usePlayerStore } from '../stores/playerStore';
import { ChannelVisualizer } from './ChannelVisualizer';

const webgl = vi.hoisted(() => ({ software: false }));
vi.mock('../lib/webgl', () => ({
  supportsWebGL: () => true,
  hasSoftwareWebGL: () => webgl.software,
}));
vi.mock('../lib/useArtworkPalette', () => ({
  useArtworkPalette: (url: string | null | undefined) =>
    url ? { average: [0, 0, 255], colors: [[0, 0, 255]] } : null,
}));
vi.mock('./visuals/ThreeVisualizer', () => ({
  ThreeVisualizer: ({
    scheme,
    still,
    lowPower,
  }: {
    scheme: VisualizerScheme;
    still?: boolean;
    lowPower?: boolean;
  }) => (
    <div
      data-testid="three-visualizer"
      data-still={String(Boolean(still))}
      data-low-power={String(Boolean(lowPower))}
      data-accent={scheme.accent}
      data-highlight={scheme.highlight}
      data-bg={scheme.bg}
    />
  ),
}));

const CHANNEL_SCHEME = {
  accent: '#FF8800',
  highlight: '#FFEE00',
  bg: '#101010',
};

describe('ChannelVisualizer', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    webgl.software = false;
  });

  it('keeps a software-rendered backdrop and inline stage still and animates a full-quality stage', async () => {
    webgl.software = true;
    const { container, unmount } = render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        backdrop
      />,
    );
    expect(screen.queryByTestId('three-visualizer')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    unmount();

    const inline = render(
      <ChannelVisualizer preset="AURORA" colorScheme={CHANNEL_SCHEME} />,
    );
    expect(screen.queryByTestId('three-visualizer')).not.toBeInTheDocument();
    inline.unmount();

    render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        fullQuality
      />,
    );
    expect(await screen.findByTestId('three-visualizer')).toBeInTheDocument();
  });

  it('holds the stage still while nothing plays unless asked to animate when idle', async () => {
    const first = render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        fullQuality
      />,
    );
    const stage = await screen.findByTestId('three-visualizer');
    expect(stage).toHaveAttribute('data-still', 'true');
    expect(stage).toHaveAttribute('data-low-power', 'false');
    act(() => usePlayerStore.setState({ status: 'playing' }));
    expect(screen.getByTestId('three-visualizer')).toHaveAttribute(
      'data-still',
      'false',
    );
    act(() => usePlayerStore.setState({ status: 'idle' }));
    first.unmount();

    render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        animateWhenIdle
      />,
    );
    const preview = await screen.findByTestId('three-visualizer');
    expect(preview).toHaveAttribute('data-still', 'false');
    expect(preview).toHaveAttribute('data-low-power', 'true');
  });

  it('follows the Animated visuals setting on ambient stages only', async () => {
    usePlaybackPrefsStore.setState({ animatedVisuals: 'off' });
    act(() => usePlayerStore.setState({ status: 'playing' }));
    const off = render(
      <ChannelVisualizer preset="AURORA" colorScheme={CHANNEL_SCHEME} />,
    );
    expect(await screen.findByTestId('three-visualizer')).toHaveAttribute(
      'data-still',
      'true',
    );
    off.unmount();

    const full = render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        fullQuality
      />,
    );
    expect(await screen.findByTestId('three-visualizer')).toHaveAttribute(
      'data-still',
      'false',
    );
    full.unmount();

    usePlaybackPrefsStore.setState({ animatedVisuals: 'always' });
    act(() => usePlayerStore.setState({ status: 'idle' }));
    render(<ChannelVisualizer preset="AURORA" colorScheme={CHANNEL_SCHEME} />);
    expect(await screen.findByTestId('three-visualizer')).toHaveAttribute(
      'data-still',
      'false',
    );
    usePlaybackPrefsStore.setState({ animatedVisuals: 'playing' });
  });

  it('drops an animated backdrop to the still gradient when frames drop', async () => {
    render(
      <>
        <ChannelVisualizer
          preset="AURORA"
          colorScheme={CHANNEL_SCHEME}
          backdrop
        />
        <ChannelVisualizer
          preset="AURORA"
          colorScheme={CHANNEL_SCHEME}
          backdrop
          stillWhenFramesDrop={false}
        />
      </>,
    );
    expect(await screen.findAllByTestId('three-visualizer')).toHaveLength(2);
    act(() => setBackdropFrameVerdict('slow'));
    expect(screen.getAllByTestId('three-visualizer')).toHaveLength(1);
    act(() => setBackdropFrameVerdict('pending'));
  });

  it('stays still under prefers-reduced-motion', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('reduce'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    const { container } = render(
      <ChannelVisualizer preset="AURORA" colorScheme={CHANNEL_SCHEME} />,
    );
    expect(screen.queryByTestId('three-visualizer')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes accent and highlight from the track artwork when asked', async () => {
    render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        artworkUrl="https://example.test/cover.jpg"
        followArtworkColor
      />,
    );
    const visualizer = await screen.findByTestId('three-visualizer');
    expect(visualizer).toHaveAttribute('data-accent', '#0000FF');
    expect(visualizer).toHaveAttribute('data-highlight', '#CF70FF');
    expect(visualizer).toHaveAttribute('data-bg', '#09091B');
  });

  it('keeps the channel scheme for other artwork', async () => {
    render(
      <ChannelVisualizer
        preset="AURORA"
        colorScheme={CHANNEL_SCHEME}
        artworkUrl="https://example.test/avatar.jpg"
      />,
    );
    const visualizer = await screen.findByTestId('three-visualizer');
    expect(visualizer).toHaveAttribute('data-accent', CHANNEL_SCHEME.accent);
    expect(visualizer).toHaveAttribute(
      'data-highlight',
      CHANNEL_SCHEME.highlight,
    );
  });
});
