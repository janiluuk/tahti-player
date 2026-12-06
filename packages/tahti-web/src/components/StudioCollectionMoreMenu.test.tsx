import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import * as studio from '../api/studio';
import type { StudioCollection } from '../api/studio-types';
import { renderWithRouter } from '../test/renderWithRouter';
import { StudioCollectionMoreMenu } from './StudioCollectionMoreMenu';

const collection = (overrides: Partial<StudioCollection>) =>
  ({
    id: 'c1',
    slug: 'sets',
    name: 'Sets',
    style: 'PLAYLIST',
    visibility: 'PUBLIC',
    ...overrides,
  }) as StudioCollection;

async function openMenu(col: StudioCollection, onChanged = vi.fn()) {
  await renderWithRouter(
    <StudioCollectionMoreMenu
      col={col}
      kindLabel="playlist"
      onChanged={onChanged}
      onDeleted={() => undefined}
    />,
  );
  await userEvent.click(
    screen.getByRole('button', { name: `More options for ${col.name}` }),
  );
  return onChanged;
}

describe('StudioCollectionMoreMenu', () => {
  it('marks a playlist named like a set as a DJ set series', async () => {
    const saved = collection({ style: 'DJ_SET_SERIES' });
    const patch = vi
      .spyOn(studio, 'patchStudioCollection')
      .mockResolvedValue({ ok: true, data: saved });
    const onChanged = await openMenu(collection({}));

    await userEvent.click(await screen.findByText('Mark as DJ set series'));

    expect(patch).toHaveBeenCalledWith('sets', { style: 'DJ_SET_SERIES' });
    await vi.waitFor(() => expect(onChanged).toHaveBeenCalledWith(saved));
  });

  it('does not offer it for ordinary playlists or existing DJ set series', async () => {
    await openMenu(collection({ name: 'Road trip' }));
    await waitFor(() => {
      expect(screen.getByText('Make private')).toBeVisible();
    });
    expect(screen.queryByText('Mark as DJ set series')).toBeNull();
  });
});
