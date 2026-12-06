// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as studio from '../../api/studio';
import type { AuthUser } from '../../api/types';
import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioEditorProjectView } from './StudioEditorProjectView';

const artist = {
  id: 'a1',
  username: 'artist',
  role: 'ARTIST',
  hasChannel: true,
} as AuthUser;

describe('StudioEditorProjectView', () => {
  afterEach(() => {
    useAuthStore.setState({ user: null });
    cleanup();
    vi.restoreAllMocks();
  });

  it('never saves a blank timeline over a project that failed to load', async () => {
    useAuthStore.setState({ user: artist, hydrated: true });
    const fetch = vi
      .spyOn(studio, 'fetchEditorProject')
      .mockResolvedValueOnce({
        data: { id: 'p1', title: 'Unavailable', updatedAt: '2026-12-06' },
        meta: { source: 'api', reason: 'Server error' },
      } as Awaited<ReturnType<typeof studio.fetchEditorProject>>)
      .mockResolvedValueOnce({
        data: {
          id: 'p1',
          title: 'Night edit',
          updatedAt: '2026-12-06',
          timeline: { version: 1, durationSec: 60, tracks: [] },
          sources: [],
        },
        meta: { source: 'api' },
      } as unknown as Awaited<ReturnType<typeof studio.fetchEditorProject>>);
    const save = vi
      .spyOn(studio, 'updateEditorProject')
      .mockResolvedValue({ ok: true } as Awaited<
        ReturnType<typeof studio.updateEditorProject>
      >);
    await renderWithRouter(<StudioEditorProjectView id="p1" />, {
      paths: ['/studio/editor'],
    });
    expect(await screen.findByText('Couldn’t open this project')).toBeTruthy();
    expect(screen.queryByText('Unavailable')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByRole('heading', { name: 'Night edit' }),
    ).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(save).not.toHaveBeenCalled();
  });

  it('does not save when a project opens without edits', async () => {
    useAuthStore.setState({ user: artist, hydrated: true });
    vi.spyOn(studio, 'fetchEditorProject').mockResolvedValue({
      data: {
        id: 'p2',
        title: 'Quiet open',
        updatedAt: '2026-12-06',
        timeline: { version: 1, durationSec: 30, tracks: [] },
        sources: [],
      },
      meta: { source: 'api' },
    } as unknown as Awaited<ReturnType<typeof studio.fetchEditorProject>>);
    const save = vi
      .spyOn(studio, 'updateEditorProject')
      .mockResolvedValue({ ok: true } as Awaited<
        ReturnType<typeof studio.updateEditorProject>
      >);
    await renderWithRouter(<StudioEditorProjectView id="p2" />, {
      paths: ['/studio/editor'],
    });
    expect(
      await screen.findByRole('heading', { name: 'Quiet open' }),
    ).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(save).not.toHaveBeenCalled();
  });
});
