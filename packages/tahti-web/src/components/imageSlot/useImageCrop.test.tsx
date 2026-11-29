import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ImageSlot } from '../../lib/imageSlots';
import { confirmImageCrop } from '../../test/imageCropMock';
import { useImageCrop, type UseImageCrop } from './useImageCrop';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../../test/imageCropMock'))
    .MockImageCropDialog,
}));

let api: UseImageCrop;

function Harness() {
  const crop = useImageCrop();
  api = crop;
  return <div>{crop.cropDialog}</div>;
}

const png = (name = 'cover.png') =>
  new File(['x'], name, { type: 'image/png' });

const start = (file: File, slot: ImageSlot) => {
  let pending!: Promise<File | null>;
  act(() => {
    pending = api.cropImage(file, slot);
  });
  return pending;
};

describe('useImageCrop', () => {
  it('opens the crop step with the slot preset and resolves the crop', async () => {
    render(<Harness />);
    const pending = start(png(), 'avatar');
    const dialog = screen.getByTestId('crop-dialog');
    expect(dialog.dataset).toMatchObject({
      file: 'cover.png',
      aspect: '1',
      size: '800',
      shape: 'round',
    });
    await confirmImageCrop();
    await expect(pending).resolves.toMatchObject({
      name: 'cover.webp',
      type: 'image/webp',
    });
    expect(screen.queryByTestId('crop-dialog')).toBeNull();
  });

  it('resolves null when the crop is cancelled', async () => {
    render(<Harness />);
    const pending = start(png(), 'banner');
    expect(screen.getByTestId('crop-dialog').dataset.aspect).toBe('3');
    act(() => screen.getByRole('button', { name: 'Drop it' }).click());
    await expect(pending).resolves.toBeNull();
  });

  it('passes GIF and SVG files through without a crop step', async () => {
    render(<Harness />);
    const gif = new File(['x'], 'a.gif', { type: 'image/gif' });
    await expect(start(gif, 'avatar')).resolves.toBe(gif);
    expect(screen.queryByTestId('crop-dialog')).toBeNull();
  });

  it('drops an older request when a new file is picked', async () => {
    render(<Harness />);
    const first = start(png('one.png'), 'cover');
    start(png('two.png'), 'cover');
    await expect(first).resolves.toBeNull();
    expect(screen.getByTestId('crop-dialog').dataset.file).toBe('two.png');
  });

  it('resolves a pending crop with null on unmount', async () => {
    const { unmount } = render(<Harness />);
    const pending = start(png(), 'cover');
    unmount();
    await expect(pending).resolves.toBeNull();
  });

  it('crops a single picked file and only scales several', async () => {
    render(<Harness />);
    let single!: Promise<File[]>;
    act(() => {
      single = api.prepareImages([png('one.png')], 'photo');
    });
    expect(screen.getByTestId('crop-dialog').dataset.aspect).toBe('source');
    await confirmImageCrop();
    await expect(single).resolves.toEqual([
      expect.objectContaining({ name: 'one.webp' }),
    ]);

    const many = [png('a.png'), png('b.png')];
    await expect(api.prepareImages(many, 'photo')).resolves.toEqual(many);
    expect(screen.queryByTestId('crop-dialog')).toBeNull();
  });
});
