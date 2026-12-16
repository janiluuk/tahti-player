// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StudioCollection, StudioSound } from '../../api/studio-types';
import { useAuthStore } from '../../stores/authStore';
import { StudioCollectionEditView } from './StudioCollectionEditView';

const TEST_ROW_HEIGHT = 42;

vi.mock('../../api/me-restrictions', () => ({
  fetchMyRestrictions: vi.fn(async () => [
    { type: 'UPLOAD', reason: 'Copyright strikes', expiresAt: null },
  ]),
}));

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: (opts: { count: number }) => {
    const count = Math.max(0, Number(opts?.count ?? 0));
    return {
      getVirtualItems: () =>
        Array.from({ length: count }).map((_, i) => ({
          index: i,
          start: i * TEST_ROW_HEIGHT,
          end: (i + 1) * TEST_ROW_HEIGHT,
          key: i,
          size: TEST_ROW_HEIGHT,
        })),
      getTotalSize: () => count * TEST_ROW_HEIGHT,
    };
  },
}));

const addStudioCollectionItem = vi.fn();
let collectionName = 'Original Name';
let collectionItems: StudioCollection['items'] = [];
let collectionFailure: string | null = null;
let collectionId: string | undefined;
const sounds: StudioSound[] = [
  { id: 'sound-1', title: 'Bonus Track', status: 'READY' },
];

function makeCollection(): StudioCollection {
  return {
    ...(collectionId ? { id: collectionId } : {}),
    slug: 'my-album',
    name: collectionName,
    isPublic: true,
    items: collectionItems,
  };
}

vi.mock('../../api/studio', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/studio')>();
  return {
    ...actual,
    fetchStudioCollection: async () =>
      collectionFailure
        ? {
            data: { slug: 'my-album', name: 'my-album', items: [] },
            meta: { source: 'api' as const, reason: collectionFailure },
          }
        : {
            data: makeCollection(),
            meta: { source: 'mock' as const },
          },
    fetchStudioSounds: async () => ({
      data: sounds,
      meta: { source: 'mock' as const },
    }),
    fetchCollectionGallery: async () => ({
      data: {
        galleryMode: 'NONE',
        slideshowImages: [],
        videoBackgroundUrl: null,
      },
      meta: { loaded: true },
    }),
    addStudioCollectionItem: (...args: unknown[]) =>
      addStudioCollectionItem(...args),
  };
});

function createRouterFor(entry = '/studio/collections/my-album?edit=true') {
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const route = createRoute({
    getParentRoute: () => rootRoute,
    path: '/studio/collections/$slug',
    component: () => <StudioCollectionEditView slug="my-album" />,
  });
  return createRouter({
    routeTree: rootRoute.addChildren([route]),
    history: createMemoryHistory({
      initialEntries: [entry],
    }),
  });
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubEnv('VITE_FORCE_MOCK', '1');
  collectionName = 'Original Name';
  collectionItems = [];
  collectionFailure = null;
  addStudioCollectionItem.mockImplementation(async () => {
    // The server round trip that follows a successful add would normally
    // reflect any concurrent server-side change too — simulate that here.
    collectionName = 'Server Name';
    return { ok: true };
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

async function renderView(entry?: string) {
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
  });
  const router = createRouterFor(entry);
  await act(async () => {
    root.render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function switchTab(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('tab', { name }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('StudioCollectionEditView add-track keeps unsaved details edits', () => {
  it('does not overwrite an in-progress title edit when a track is added', async () => {
    await renderView('/studio/collections/my-album?edit=true&tab=details');

    const titleInput = screen.getByLabelText('Title') as HTMLInputElement;
    await act(async () =>
      fireEvent.change(titleInput, { target: { value: 'My Edited Name' } }),
    );
    expect(titleInput.value).toBe('My Edited Name');

    await switchTab('Tracks');
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: /Add content to/ })),
    );
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Add' })),
    );

    expect(addStudioCollectionItem).toHaveBeenCalledWith('my-album', 'sound-1');
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Done' })),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The Details tab still shows the unsaved edit — a full reload() would
    // have overwritten it with the (changed) server value.
    await switchTab('Details');
    expect((screen.getByLabelText('Title') as HTMLInputElement).value).toBe(
      'My Edited Name',
    );
  });
});

describe('StudioCollectionEditView contributions', () => {
  it('shows who added a track and their note on its row', async () => {
    collectionItems = [
      {
        id: 'item-1',
        position: 0,
        soundId: 'sound-9',
        sound: { id: 'sound-9', title: 'Shared Track' },
        addedBy: { username: 'mira', displayName: 'mira@example.com' },
        addNote: 'Perfect opener',
      },
    ];

    await renderView();

    expect(screen.getByTestId('collection-contribution')).toHaveTextContent(
      'Added by @mira · “Perfect opener”',
    );
    expect(document.body.textContent).not.toContain('mira@example.com');
  });
  it('says when imports are blocked by an upload ban', async () => {
    collectionId = 'col-1';
    try {
      await renderView();
      expect(await screen.findByText('Uploads are blocked')).toBeTruthy();
    } finally {
      collectionId = undefined;
    }
  });
});

describe('StudioCollectionEditView load failure', () => {
  it('shows an error instead of an editable blank collection', async () => {
    collectionFailure = 'HTTP 502';
    await renderView();
    expect(screen.getByText('Could not load this collection')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Done editing' })).toBeNull();

    collectionFailure = null;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByRole('button', { name: 'Done editing' })).toBeTruthy();
  });
});

describe('StudioCollectionEditView read-only view', () => {
  it('shows the header and tracks but no form until Edit details is pressed', async () => {
    await renderView('/studio/collections/my-album');
    expect(
      container.querySelector(
        '[data-testid="studio-collection-social-header"]',
      ),
    ).not.toBeNull();
    expect(container.textContent).toContain('Tracklist');
    expect(container.textContent).not.toContain('Text layer');
    expect(
      container.querySelector('button[aria-label="Save"]') ??
        [...container.querySelectorAll('button')].find(
          (button) => button.textContent === 'Save',
        ),
    ).toBeUndefined();
    const edit = container.querySelector(
      'button[aria-label="Edit details"]',
    ) as HTMLButtonElement;
    expect(edit).not.toBeNull();
    expect(edit.getAttribute('aria-pressed')).toBe('false');
    await act(async () => {
      edit.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(
      container.querySelector('button[aria-label="Done editing"]'),
    ).not.toBeNull();
    expect(
      [...container.querySelectorAll('button')].some(
        (button) => button.textContent === 'Save',
      ),
    ).toBe(true);
  });
});

describe('StudioCollectionEditView empty tracklist', () => {
  beforeEach(() => {
    collectionId = 'col-1';
  });
  afterEach(() => {
    collectionId = undefined;
  });

  it('Add tracks switches a read-only collection to editing', async () => {
    await renderView('/studio/collections/my-album');
    expect(screen.getByText('No tracks yet')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add tracks' }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(
      container.querySelector('button[aria-label="Done editing"]'),
    ).not.toBeNull();
    expect(screen.getByTestId('collection-import-panels')).toBeTruthy();
  });

  it('Add tracks scrolls to the import panels while editing', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    await renderView();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Add tracks' })),
    );
    await waitFor(() =>
      expect(scrollIntoView.mock.contexts).toContain(
        screen.getByTestId('collection-import-panels'),
      ),
    );
  });
});
