// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act, fireEvent, screen } from '@testing-library/react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../stores/authStore';
import { StudioUploadView } from './StudioUploadView';

const uploadSoundFile = vi.fn();
const recentBroadcasts = vi.fn();

vi.mock('../../api/studio', () => ({
  uploadSoundFile: (...args: unknown[]) => uploadSoundFile(...args),
  fetchEditorSource: async () => ({
    data: { url: 'https://cdn.example.com/a.mp3' },
    meta: { source: 'mock' as const },
  }),
}));

vi.mock('../../api/broadcast', () => ({
  fetchRecentBroadcasts: (...args: unknown[]) => recentBroadcasts(...args),
}));

vi.mock('../../plugins/import-sources', () => ({
  importSourcePlugins: [],
}));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  recentBroadcasts.mockResolvedValue({
    data: [],
    meta: { source: 'mock' as const },
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.clearAllMocks();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

async function renderUpload() {
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'artist@tahti.live',
      username: 'artist',
      displayName: 'An Artist',
      role: 'ARTIST',
      isBoard: false,
      isMember: true,
      channel: { slug: 'artist', state: 'OFFLINE' },
    },
    hydrated: true,
    loading: false,
    profileLoaded: true,
  });
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const uploadRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/studio/upload',
    component: StudioUploadView,
  });
  const soundRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/studio/sounds/$id',
    component: function Sound() {
      const { id } = soundRoute.useParams();
      return <div>Sound editor {id}</div>;
    },
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([uploadRoute, soundRoute]),
    history: createMemoryHistory({ initialEntries: ['/studio/upload'] }),
  });
  await act(async () => {
    root.render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return router;
}

describe('StudioUploadView', () => {
  it('uploads the chosen file and opens its sound page', async () => {
    uploadSoundFile.mockResolvedValue({
      ok: true,
      itemId: 'sound-42',
      meta: { source: 'mock' },
    });
    const router = await renderUpload();
    const file = new File(['audio'], 'track.wav', { type: 'audio/wav' });

    expect(
      screen.queryByRole('button', { name: 'Upload file' }),
    ).not.toBeInTheDocument();

    await act(async () =>
      fireEvent.change(screen.getByLabelText('Choose audio file'), {
        target: { files: [file] },
      }),
    );
    const upload = screen.getByRole('button', { name: 'Upload file' });
    expect(upload).toBeEnabled();
    await act(async () => fireEvent.click(upload));

    expect(uploadSoundFile).toHaveBeenCalledWith(
      expect.objectContaining({ file, isPublic: true }),
    );
    expect(
      await screen.findByText('Sound editor sound-42'),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/studio/sounds/sound-42');
    expect(router.state.location.search).toEqual({
      edit: true,
      uploaded: true,
    });
  });

  it('uploads privately when the artist switches visibility to Private', async () => {
    uploadSoundFile.mockResolvedValue({
      ok: true,
      itemId: 'sound-43',
      meta: { source: 'mock' },
    });
    await renderUpload();
    const file = new File(['audio'], 'track.wav', { type: 'audio/wav' });
    expect(screen.getByRole('radio', { name: 'Public' })).toBeChecked();

    await act(async () =>
      fireEvent.change(screen.getByLabelText('Choose audio file'), {
        target: { files: [file] },
      }),
    );
    await act(async () =>
      fireEvent.click(screen.getByRole('radio', { name: 'Private' })),
    );
    expect(screen.getByText(/only you can hear it/)).toBeInTheDocument();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Upload file' })),
    );

    expect(uploadSoundFile).toHaveBeenLastCalledWith(
      expect.objectContaining({ file, isPublic: false }),
    );
  });

  it('stays on the upload page and shows the error when the upload fails', async () => {
    uploadSoundFile.mockResolvedValue({ ok: false, error: 'File too large' });
    const router = await renderUpload();
    const file = new File(['audio'], 'track.wav', { type: 'audio/wav' });

    await act(async () =>
      fireEvent.change(screen.getByLabelText('Choose audio file'), {
        target: { files: [file] },
      }),
    );
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Upload file' })),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'File too large',
    );
    expect(router.state.location.pathname).toBe('/studio/upload');
  });

  it('spaces the import sources away from the upload panels', async () => {
    await renderUpload();
    const sources = screen.getByRole('region', { name: 'Import sources' });
    const stack = screen.getByTestId('studio-upload-sections');
    expect(stack).toHaveClass('gap-6');
    expect(sources.parentElement).toBe(stack);
    expect(
      screen.getByRole('link', { name: 'Organise into collections →' }),
    ).toHaveAttribute('href', '/studio/collections');
  });

  it('shows progress with Cancel while the file is sent, and lets the artist cancel', async () => {
    let finish: (value: unknown) => void = () => undefined;
    uploadSoundFile.mockImplementation(
      (input: {
        onProgress: (loaded: number, total: number) => void;
        signal: AbortSignal;
      }) =>
        new Promise((resolve) => {
          finish = resolve;
          input.onProgress(40, 100);
          input.signal.addEventListener('abort', () =>
            resolve({ ok: false, error: 'Upload cancelled.', cancelled: true }),
          );
        }),
    );
    await renderUpload();
    await act(async () =>
      fireEvent.change(screen.getByLabelText('Choose audio file'), {
        target: { files: [new File(['a'], 'a.wav', { type: 'audio/wav' })] },
      }),
    );
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Upload file' })),
    );

    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.getByText('Uploading… 40%')).toBeInTheDocument();
    expect(screen.getByText(/Keep this page open/)).toBeInTheDocument();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Cancel upload' })),
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Upload file' }),
    ).toBeInTheDocument();
    finish({ ok: false, error: 'late' });
  });

  it('does not promise leaving is safe before the file is sent', async () => {
    await renderUpload();
    expect(screen.queryByText(/leave this page/i)).not.toBeInTheDocument();
  });

  it('gives the upload the whole row until there are recorded broadcasts', async () => {
    await renderUpload();
    expect(
      screen.queryByText('Last recorded broadcasts'),
    ).not.toBeInTheDocument();

    act(() => root.unmount());
    root = createRoot(container);
    recentBroadcasts.mockResolvedValue({
      data: [
        {
          id: 'b1',
          title: 'Friday set',
          startedAt: '2026-11-01T20:00:00.000Z',
          durationSec: 3600,
          soundId: 's9',
        },
      ],
      meta: { source: 'mock' as const },
    });
    await renderUpload();
    expect(screen.getByText('Last recorded broadcasts')).toBeInTheDocument();
    expect(screen.getByText('Friday set')).toBeInTheDocument();
  });
});
