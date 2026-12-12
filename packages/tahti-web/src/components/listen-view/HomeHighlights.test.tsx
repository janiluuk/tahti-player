import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import * as client from '../../api/client';
import * as discover from '../../api/discover';
import * as latestReleases from '../../api/latest-releases';
import { usePlayerStore } from '../../stores/playerStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { NewReleasesRow, TahtiSelectsRow, TrendingRow } from './HomeHighlights';

const track = (id: string, title: string) => ({
  id: `sound:${id}`,
  title,
  artist: 'Liis Kask',
  channelSlug: 'liis-kask',
  coverUrl: null,
});

function mockRelease(slug: string, title: string, soundIds: string[]) {
  return {
    data: {
      release: {
        id: slug,
        title,
        tracks: soundIds.map((soundId, index) => ({
          id: `t-${soundId}`,
          title: `Track ${soundId}`,
          position: index + 1,
          soundId,
          audioUrl: `https://example.com/${soundId}.mp3`,
        })),
      },
      artist: { username: 'liis', displayName: 'Liis Kask', avatarUrl: null },
      targets: {},
      featuredCollections: [],
      profileUrl: '/u/liis',
      releaseUrl: `/r/${slug}`,
      embedUrl: '',
    },
    meta: { source: 'api' as const },
  };
}

function mockReleases(releases: Array<[string, string, string[]]>) {
  vi.spyOn(client, 'fetchSmartLink').mockImplementation(async (slug) => {
    const found = releases.find(([s]) => s === slug)!;
    return mockRelease(...found) as never;
  });
  vi.spyOn(latestReleases, 'fetchLatestReleases').mockResolvedValue({
    data: releases.map(([slug, title]) => ({
      id: slug,
      title,
      type: 'ALBUM',
      releaseDate: '2026-09-25T00:00:00.000Z',
      artworkUrl: null,
      smartLinkSlug: slug,
      artistDisplayName: 'Liis Kask',
      artistUsername: 'liis',
    })),
    meta: { source: 'api' },
  });
}

describe('HomeHighlights', () => {
  it('queues a whole release on Shift+click on its card', async () => {
    usePlayerStore.setState(usePlayerStore.getInitialState());
    mockReleases([['queue-me', 'Queue Me', ['q1', 'q2']]]);
    await renderWithRouter(<NewReleasesRow />);
    fireEvent.click(
      await screen.findByRole('button', { name: /^Play Queue Me/ }),
      { shiftKey: true },
    );
    await waitFor(() =>
      expect(usePlayerStore.getState().queue.map((q) => q.id)).toEqual([
        'sound:q1',
        'sound:q2',
      ]),
    );
    expect(usePlayerStore.getState().currentId).toBeNull();
  });

  it('plays every new release from Play all, or queues them with Shift', async () => {
    usePlayerStore.setState(usePlayerStore.getInitialState());
    mockReleases([
      ['all-one', 'All One', ['a1', 'a2']],
      ['all-two', 'All Two', ['b1']],
    ]);
    await renderWithRouter(<NewReleasesRow />);
    const playAll = await screen.findByTestId('listen-new-releases-play-all');
    expect(playAll).toHaveAccessibleName('Play all new releases');
    fireEvent.click(playAll);
    await waitFor(() =>
      expect(usePlayerStore.getState().currentId).toBe('sound:a1'),
    );
    expect(usePlayerStore.getState().queue.map((q) => q.id)).toEqual([
      'sound:a1',
      'sound:a2',
      'sound:b1',
    ]);

    usePlayerStore.setState(usePlayerStore.getInitialState());
    fireEvent.click(playAll, { shiftKey: true });
    await waitFor(() =>
      expect(usePlayerStore.getState().queue).toHaveLength(3),
    );
    expect(usePlayerStore.getState().currentId).toBeNull();
  });

  it('shows curated Selects linking to the track and artist', async () => {
    vi.spyOn(discover, 'fetchTahtiSelects').mockResolvedValue({
      data: [track('s1', 'Acoustic Set')],
      meta: { source: 'api' },
    });

    await renderWithRouter(<TahtiSelectsRow />);

    const link = await screen.findByRole('link', { name: 'Acoustic Set' });
    expect(link).toHaveAttribute('href', '/t/s1');
    expect(screen.getByRole('link', { name: 'Liis Kask' })).toHaveAttribute(
      'href',
      '/channel/liis-kask',
    );
  });

  it('ranks the week’s most played tracks', async () => {
    vi.spyOn(discover, 'fetchTopTracks').mockResolvedValue({
      data: [track('a', 'First'), track('b', 'Second')],
      meta: { source: 'api' },
    });

    await renderWithRouter(<TrendingRow />);

    expect(await screen.findByRole('link', { name: 'First' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Second' })).toBeVisible();
    const ranks = screen.getAllByTestId('track-rank');
    expect(ranks).toHaveLength(2);
    expect(ranks[0]).toHaveTextContent('Rank 1');
    expect(ranks[1]).toHaveTextContent('Rank 2');
  });

  it('plays a release from its card, shows its type pill and preserves its title link', async () => {
    usePlayerStore.setState(usePlayerStore.getInitialState());
    vi.spyOn(client, 'fetchSmartLink').mockResolvedValue({
      data: {
        release: {
          id: 'r1',
          title: 'Night Drive',
          tracks: [
            {
              id: 't1',
              title: 'First track',
              position: 1,
              soundId: 's1',
              audioUrl: 'https://example.com/first.mp3',
            },
            {
              id: 't2',
              title: 'Second track',
              position: 2,
              soundId: 's2',
              audioUrl: 'https://example.com/second.mp3',
            },
          ],
        },
        artist: { username: 'liis', displayName: 'Liis Kask', avatarUrl: null },
        targets: {},
        featuredCollections: [],
        profileUrl: '/u/liis',
        releaseUrl: '/r/liis-night-drive',
        embedUrl: '',
      },
      meta: { source: 'api' },
    });
    vi.spyOn(latestReleases, 'fetchLatestReleases').mockResolvedValue({
      data: [
        {
          id: 'r1',
          title: 'Night Drive',
          type: 'EP',
          releaseDate: '2026-09-25T00:00:00.000Z',
          artworkUrl: null,
          smartLinkSlug: 'liis-night-drive',
          artistDisplayName: 'Liis Kask',
          artistUsername: 'liis',
        },
      ],
      meta: { source: 'api' },
    });

    await renderWithRouter(<NewReleasesRow />);

    expect(
      await screen.findByRole('link', { name: 'Night Drive' }),
    ).toHaveAttribute('href', '/r/liis-night-drive');
    expect(screen.getByRole('link', { name: 'Liis Kask' })).toBeVisible();
    expect(screen.getByText('EP')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: /^Play Night Drive/ }),
    );
    await waitFor(() =>
      expect(usePlayerStore.getState().currentId).toBe('sound:s1'),
    );
    expect(usePlayerStore.getState().queue).toHaveLength(2);
    expect(screen.getByTestId('card')).toHaveAttribute('data-playing', 'true');
    await userEvent.click(
      screen.getByRole('button', { name: 'Pause Night Drive' }),
    );
    expect(usePlayerStore.getState().status).toBe('paused');
    expect(screen.getByTestId('card')).not.toHaveAttribute('data-playing');
  });

  it('offers Retry when the request fails', async () => {
    vi.spyOn(discover, 'fetchTahtiSelects').mockResolvedValue({
      data: [],
      meta: { source: 'mock', reason: 'Network error' },
    });

    await renderWithRouter(<TahtiSelectsRow />);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Retry/ })).toBeVisible(),
    );
  });

  it('shows the last loaded Selects at once and keeps them when the refresh fails', async () => {
    const fetch = vi.spyOn(discover, 'fetchTahtiSelects').mockResolvedValue({
      data: [track('s1', 'Acoustic Set')],
      meta: { source: 'api' },
    });
    await renderWithRouter(<TahtiSelectsRow />);
    expect(
      await screen.findByRole('link', { name: 'Acoustic Set' }),
    ).toBeVisible();
    cleanup();

    fetch.mockReturnValue(new Promise(() => {}));
    await renderWithRouter(<TahtiSelectsRow />);
    expect(screen.getByRole('link', { name: 'Acoustic Set' })).toBeVisible();
    cleanup();

    fetch.mockResolvedValue({
      data: [],
      meta: { source: 'api', reason: 'HTTP 502' },
    });
    await renderWithRouter(<TahtiSelectsRow />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    expect(screen.getByRole('link', { name: 'Acoustic Set' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Retry/ })).toBeNull();
  });

  it('limits Trending to 12 rows then reveals the rest on Show more', async () => {
    vi.spyOn(discover, 'fetchTopTracks').mockResolvedValue({
      data: Array.from({ length: 20 }, (_, i) => track(`t${i}`, `Trend ${i}`)),
      meta: { source: 'api' },
    });

    const { container } = await renderWithRouter(<TrendingRow />);
    expect(await screen.findByRole('link', { name: 'Trend 0' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Trend 11' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Trend 12' })).toBeNull();
    const before = container.querySelectorAll('*').length;
    fireEvent.click(
      screen.getByRole('button', { name: /Show 8 more tracks/i }),
    );
    expect(screen.getByRole('link', { name: 'Trend 12' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Trend 19' })).toBeVisible();
    expect(container.querySelectorAll('*').length).toBeLessThan(before + 1200);
  });
});
