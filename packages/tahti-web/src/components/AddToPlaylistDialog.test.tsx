// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { expectFocusReturns } from '@tahti-player/ui/test';

import type { TahtiNativeLibrary } from '../lib/nativeLibrary';
import { AddToPlaylistDialog } from './AddToPlaylistDialog';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('AddToPlaylistDialog', () => {
  afterEach(cleanup);

  it('returns focus to the opener on close', async () => {
    const user = userEvent.setup();
    const library = {
      playlists: { list: vi.fn().mockResolvedValue([]) },
    } as unknown as TahtiNativeLibrary;
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Add to playlist
          </button>
          <AddToPlaylistDialog
            isOpen={open}
            onClose={() => setOpen(false)}
            library={library}
            resolveTrackIds={async () => []}
            summary="1 track"
          />
        </>
      );
    }
    await act(async () => {
      render(<Harness />);
    });
    const opener = screen.getByRole('button', { name: 'Add to playlist' });
    await user.click(opener);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await expectFocusReturns(opener, async () => {
      await user.keyboard('{Escape}');
    });
  });

  it('says the playlists failed to load instead of "No playlists yet"', async () => {
    const list = vi
      .fn()
      .mockRejectedValueOnce(new Error('library offline'))
      .mockResolvedValueOnce([]);
    const library = { playlists: { list } } as unknown as TahtiNativeLibrary;
    await act(async () => {
      render(
        <AddToPlaylistDialog
          isOpen
          onClose={() => {}}
          library={library}
          resolveTrackIds={async () => []}
          summary="1 track"
        />,
      );
    });
    expect(screen.getByText('Could not load your playlists')).toBeTruthy();
    expect(screen.queryByText(/No playlists yet/)).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    });
    expect(screen.getByText(/No playlists yet/)).toBeTruthy();
  });
});
