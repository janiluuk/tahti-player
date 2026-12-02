// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  NativeSoulseek,
  NativeSoulseekDownloadProgress,
  NativeSoulseekDownloadResult,
  NativeSoulseekSearchResult,
} from '../../lib/native-library/soulseek';
import { SoulseekAddonCard } from './SoulseekAddonCard';
import { rankSoulseekResults } from './SoulseekSearchDialog';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

const result = (
  overrides: Partial<NativeSoulseekSearchResult> = {},
): NativeSoulseekSearchResult => ({
  username: 'alice',
  filename: '@@music\\Artist\\Album\\01 Song.flac',
  size: 30 * 1024 * 1024,
  bitrate: 1411,
  duration: 245,
  freeSlot: true,
  speed: 5000,
  queue: 0,
  ...overrides,
});

const IMPORTED: NativeSoulseekDownloadResult = {
  path: '/Music/Soulseek/01 Song.flac',
  import: { imported: 1, skipped: 0, errors: [], cancelled: false },
};

function fakeSoulseek(found: NativeSoulseekSearchResult[]) {
  let progress: ((value: NativeSoulseekDownloadProgress) => void) | null = null;
  let finish: ((value: NativeSoulseekDownloadResult) => void) | null = null;
  let fail: ((error: Error) => void) | null = null;
  const soulseek = {
    getSettings: vi.fn(async () => ({
      username: 'listener',
      listenPort: 2234,
      enabled: true,
      passwordSaved: true,
    })),
    saveSettings: vi.fn(),
    setEnabled: vi.fn(),
    testConnection: vi.fn(),
    search: vi.fn(async () => found),
    download: vi.fn(
      (input: { id: string }) =>
        new Promise<NativeSoulseekDownloadResult>((resolve, reject) => {
          finish = resolve;
          fail = reject;
          progress?.({ id: input.id, received: 0, total: 0 });
        }),
    ),
    cancelDownload: vi.fn(async () => {
      fail?.(new Error('cancelled'));
    }),
    onDownloadProgress: vi.fn((listener) => {
      progress = listener;
      return () => {
        progress = null;
      };
    }),
  } satisfies NativeSoulseek;
  return {
    soulseek,
    emit: (value: NativeSoulseekDownloadProgress) => progress?.(value),
    finish: (value: NativeSoulseekDownloadResult) => finish?.(value),
  };
}

async function openSearch(soulseek: NativeSoulseek) {
  await act(async () => {
    render(<SoulseekAddonCard soulseek={soulseek} />);
  });
  fireEvent.click(screen.getByRole('button', { name: 'Search Soulseek' }));
  fireEvent.change(screen.getByTestId('soulseek-query'), {
    target: { value: 'artist song' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  });
}

describe('SoulseekSearchDialog', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('searches and lists results by file name', async () => {
    const { soulseek } = fakeSoulseek([result()]);
    await openSearch(soulseek);
    expect(soulseek.search).toHaveBeenCalledWith('artist song');
    expect(screen.getByText('01 Song.flac')).toBeInTheDocument();
    expect(screen.getByText('alice · 30 MB')).toBeInTheDocument();
    expect(screen.getByText('Results: 1')).toBeInTheDocument();
  });

  it('never shows an email address as the peer name', async () => {
    const { soulseek } = fakeSoulseek([result({ username: 'me@example.com' })]);
    await openSearch(soulseek);
    expect(screen.queryByText(/example\.com/)).toBeNull();
    expect(screen.getByText('Soulseek user · 30 MB')).toBeInTheDocument();
  });

  it('downloads with progress and reports the import', async () => {
    const fake = fakeSoulseek([result()]);
    await openSearch(fake.soulseek);
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Download 01 Song.flac' }),
      );
    });
    expect(fake.soulseek.download).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'alice',
        filename: '@@music\\Artist\\Album\\01 Song.flac',
      }),
    );
    expect(screen.getByText('Waiting for the other user…')).toBeInTheDocument();
    const id = fake.soulseek.download.mock.calls[0][0].id;
    act(() => fake.emit({ id, received: 50, total: 200 }));
    expect(screen.getByText('25%')).toBeInTheDocument();
    await act(async () => fake.finish(IMPORTED));
    expect(toast.success).toHaveBeenCalledWith(
      '01 Song.flac added to your library',
    );
  });

  it('cancels a running download', async () => {
    const fake = fakeSoulseek([result()]);
    await openSearch(fake.soulseek);
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Download 01 Song.flac' }),
      );
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Cancel the download of 01 Song.flac',
        }),
      );
    });
    expect(fake.soulseek.cancelDownload).toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith('Download cancelled');
    expect(
      screen.getByRole('button', { name: 'Download 01 Song.flac' }),
    ).not.toBeDisabled();
  });

  it('maps native error codes to copy', async () => {
    const { soulseek } = fakeSoulseek([]);
    soulseek.search.mockRejectedValueOnce(new Error('busy'));
    await openSearch(soulseek);
    expect(
      screen.getByText(
        'Soulseek is busy with another search or download. Try again when it finishes.',
      ),
    ).toBeInTheDocument();
  });

  it('ranks free slots, then short queues, then fast peers', () => {
    const ranked = rankSoulseekResults([
      result({ username: 'busy', freeSlot: false }),
      result({ username: 'slow', speed: 10 }),
      result({ username: 'queued', queue: 3, speed: 9000 }),
      result({ username: 'fast', speed: 9000 }),
    ]);
    expect(ranked.map((row) => row.username)).toEqual([
      'fast',
      'slow',
      'queued',
      'busy',
    ]);
  });
});
