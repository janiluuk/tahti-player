// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TahtiPlayable } from '../api/types';
import { usePlayerStore } from '../stores/playerStore';
import { ConnectedPlayerBar } from './ConnectedPlayerBar';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => vi.fn(),
}));
vi.mock('./PlayerSeekBar', () => ({
  ConnectedSeekBar: () => <div>seek bar</div>,
  PlayerLiveBadge: () => <span>live</span>,
}));
vi.mock('./SidebarQueuePanel', () => ({ SidebarQueuePanel: () => null }));

const TRACK: TahtiPlayable = {
  id: 'sound:abc',
  kind: 'sound',
  title: 'Night Drive',
  artist: 'Aino',
  streamUrl: 'https://cdn.example/a.mp3',
  protocol: 'https',
};

const realMatchMedia = window.matchMedia;

function stubViewport(phone: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: phone && query === '(max-width: 767px)',
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

const NAMED = '[view-transition-name:player-bar]';

describe('ConnectedPlayerBar during page transitions', () => {
  beforeEach(() => {
    usePlayerStore.getState().clearQueue();
    usePlayerStore.getState().playFromList([TRACK], 0);
  });

  afterEach(() => {
    cleanup();
    window.matchMedia = realMatchMedia;
    usePlayerStore.getState().clearQueue();
  });

  it('is its own transition group on a desktop, so a page cannot cover it', async () => {
    stubViewport(false);
    await act(async () => {
      render(<ConnectedPlayerBar />);
    });
    expect(screen.getByRole('contentinfo').className).toContain(NAMED);
  });

  it('is its own transition group on a phone', async () => {
    stubViewport(true);
    await act(async () => {
      render(<ConnectedPlayerBar />);
    });
    expect(screen.getByTestId('mobile-player-bar').className).toContain(NAMED);
  });
});
