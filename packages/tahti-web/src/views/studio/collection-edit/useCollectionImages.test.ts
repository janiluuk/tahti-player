// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../../api/image-from-url';
import type { StudioCollection } from '../../../api/studio-types';
import { useCollectionImages } from './useCollectionImages';

const uploadCollectionCover = vi.hoisted(() => vi.fn());
vi.mock('../../../api/studio', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/studio')>()),
  uploadCollectionCover,
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('useCollectionImages coverFromUrl', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('saves the fetched cover and closes the upload dialog', async () => {
    vi.spyOn(api, 'setCollectionCoverFromUrl').mockResolvedValue({
      ok: true,
      url: 'https://cdn/c.jpg',
    });
    const setCol = vi.fn();
    const { result } = renderHook(() =>
      useCollectionImages('late-night', setCol),
    );
    act(() => result.current.setUploadTarget('cover'));
    let saved = false;
    await act(async () => {
      saved = await result.current.coverFromUrl('https://example.com/c.jpg');
    });
    expect(saved).toBe(true);
    expect(api.setCollectionCoverFromUrl).toHaveBeenCalledWith(
      'late-night',
      'https://example.com/c.jpg',
    );
    expect(result.current.coverUrl).toBe('https://cdn/c.jpg');
    expect(result.current.uploadTarget).toBeNull();
    const update = setCol.mock.calls[0]![0] as (
      current: StudioCollection | null,
    ) => StudioCollection | null;
    expect(update({ slug: 'late-night' } as StudioCollection)?.coverUrl).toBe(
      'https://cdn/c.jpg',
    );
  });

  it('keeps the dialog open when the image is refused', async () => {
    vi.spyOn(api, 'setCollectionCoverFromUrl').mockResolvedValue({
      ok: false,
      error: 'Not an image',
    });
    const { result } = renderHook(() =>
      useCollectionImages('late-night', vi.fn()),
    );
    act(() => result.current.setUploadTarget('cover'));
    let saved = true;
    await act(async () => {
      saved = await result.current.coverFromUrl('https://example.com/page');
    });
    expect(saved).toBe(false);
    expect(result.current.uploadTarget).toBe('cover');
  });
});

describe('useCollectionImages uploadCoverFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes the stored cover key on so the original can be kept', async () => {
    uploadCollectionCover.mockResolvedValue({
      ok: true,
      coverUrl: 'https://s3/c.webp?sig',
      coverKey: 'collections/aino/late-night/cover-a.webp',
    });
    const { result } = renderHook(() =>
      useCollectionImages('late-night', vi.fn()),
    );
    const file = new File(['x'], 'c.webp', { type: 'image/webp' });
    await expect(result.current.uploadCoverFile(file)).resolves.toEqual({
      ok: true,
      data: {
        url: 'https://s3/c.webp?sig',
        key: 'collections/aino/late-night/cover-a.webp',
      },
    });
  });
});
