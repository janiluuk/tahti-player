import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '@tahti-player/tailwind-config';

import { PlayerBar } from './PlayerBar';

describe('PlayerBar', () => {
  it('(Snapshot) default render', () => {
    const { asFragment } = render(
      <PlayerBar
        left={
          <PlayerBar.NowPlaying
            title="Song Title"
            artist="Artist Name"
            coverUrl="https://picsum.photos/48"
          />
        }
        center={<PlayerBar.Controls />}
        right={<PlayerBar.Volume defaultValue={75} />}
      />,
    );
    expect(asFragment()).toMatchSnapshot();
  });

  it('(Snapshot) active states render', () => {
    const { asFragment } = render(
      <PlayerBar
        left={
          <PlayerBar.NowPlaying
            title="Crystalized"
            artist="XX"
            coverUrl="https://picsum.photos/48"
          />
        }
        center={
          <PlayerBar.Controls isPlaying isShuffleActive repeatMode="all" />
        }
        right={<PlayerBar.Volume defaultValue={60} />}
      />,
    );
    expect(asFragment()).toMatchSnapshot();
  });

  it('shows a spinner on the play button while loading and keeps the pause action', () => {
    const { getByTestId, queryByTestId, rerender } = render(
      <PlayerBar.Controls isPlaying isLoading />,
    );
    const button = getByTestId('player-pause-button');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Pause');
    expect(getByTestId('player-loading-spinner')).toBeTruthy();

    rerender(<PlayerBar.Controls isPlaying />);
    expect(queryByTestId('player-loading-spinner')).toBeNull();
    expect(getByTestId('player-pause-button').hasAttribute('aria-busy')).toBe(
      false,
    );
  });

  it('(Snapshot) long metadata truncation', () => {
    const longTitle =
      'An Incredibly, Ridiculously Long Song Title That Should Truncate Nicely';
    const longArtist =
      'A Very Long Artist Name Featuring Another Long Artist With Even More Characters';
    const { asFragment, getByTestId } = render(
      <div style={{ width: 420 }}>
        <PlayerBar
          left={
            <PlayerBar.NowPlaying
              title={longTitle}
              artist={longArtist}
              coverUrl="https://picsum.photos/48"
            />
          }
          center={<PlayerBar.Controls />}
          right={<PlayerBar.Volume defaultValue={50} />}
        />
      </div>,
    );
    expect(getByTestId('now-playing-title')).toHaveAttribute(
      'title',
      longTitle,
    );
    expect(getByTestId('player-now-playing-artist')).toHaveAttribute(
      'title',
      longArtist,
    );
    expect(asFragment()).toMatchSnapshot();
  });

  it('cover expand button calls onCoverClick', async () => {
    const onCoverClick = vi.fn();
    const user = userEvent.setup();
    render(
      <PlayerBar.NowPlaying
        title="Song Title"
        artist="Artist Name"
        coverUrl="https://picsum.photos/48"
        onCoverClick={onCoverClick}
        coverActionLabel="Open full-screen player"
      />,
    );
    await user.click(
      screen.getByRole('button', { name: 'Open full-screen player' }),
    );
    expect(onCoverClick).toHaveBeenCalledOnce();
  });

  it('(Snapshot) no artwork fallback', () => {
    const { asFragment } = render(
      <PlayerBar
        left={
          <PlayerBar.NowPlaying
            title="Untitled Track"
            artist="Unknown Artist"
          />
        }
        center={<PlayerBar.Controls />}
        right={<PlayerBar.Volume defaultValue={30} />}
      />,
    );
    expect(asFragment()).toMatchSnapshot();
  });
});
