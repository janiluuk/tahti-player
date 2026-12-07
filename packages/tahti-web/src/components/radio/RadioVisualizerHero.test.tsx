import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mockChannel, TAHTI_RADIO_SLUG } from '../../api/mock';
import { channelVizStorageKey } from '../../lib/channelVizPreset';
import { RadioVisualizerHero } from './RadioVisualizerHero';

vi.mock('../ChannelVisualizer', () => ({
  ChannelVisualizer: ({ engineMode }: { engineMode?: string | null }) => (
    <div data-testid="channel-visualizer">{engineMode ?? 'none'}</div>
  ),
}));

vi.mock('../visuals/CoverAmbience', () => ({
  CoverAmbience: ({ variant }: { variant: string }) => (
    <div data-testid="cover-ambience" data-variant={variant} />
  ),
}));

const station = mockChannel(TAHTI_RADIO_SLUG);

describe('RadioVisualizerHero visualizer menu', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('reuses the full-screen visualizer menu and persists the station choice', async () => {
    render(
      <RadioVisualizerHero
        station={station}
        logoUrl={null}
        artworkUrl="https://example.com/cover.jpg"
        info={<span>Now</span>}
        actions={<span>Actions</span>}
      />,
    );

    expect(screen.getByTestId('visualizer-mode-trigger')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('visualizer-mode-trigger'));
    const menu = await screen.findByTestId('visualizer-mode-menu');
    fireEvent.click(within(menu).getByTestId('visualizer-scene-ambient-glow'));

    expect(screen.queryByTestId('channel-visualizer')).toBeNull();
    expect(screen.getByTestId('cover-ambience')).toHaveAttribute(
      'data-variant',
      'glow',
    );
    expect(localStorage.getItem(channelVizStorageKey(TAHTI_RADIO_SLUG))).toBe(
      'ambient-glow',
    );
  });

  it('restores a saved station visualizer on mount', () => {
    localStorage.setItem(channelVizStorageKey(TAHTI_RADIO_SLUG), 'orb');
    render(
      <RadioVisualizerHero
        station={station}
        logoUrl={null}
        artworkUrl="https://example.com/cover.jpg"
        info={<span>Now</span>}
        actions={<span>Actions</span>}
      />,
    );
    expect(screen.getByTestId('channel-visualizer')).toHaveTextContent('orb');
  });
});
