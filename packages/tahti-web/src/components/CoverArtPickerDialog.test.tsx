import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmImageCrop } from '../test/imageCropMock';
import { CoverArtPickerDialog } from './CoverArtPickerDialog';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../test/imageCropMock')).MockImageCropDialog,
}));

const originals = vi.hoisted(() => ({
  fetchImageOriginal: vi.fn(),
  saveImageOriginal: vi.fn(),
  linkImageOriginal: vi.fn(),
}));
vi.mock('../api/image-originals', () => originals);
vi.mock('../api/artwork-presets', () => ({
  fetchArtworkPresets: async () => ({ data: [] }),
}));
vi.mock('../api/user-media', () => ({
  fetchUserMedia: async () => ({ data: [] }),
  uploadUserMediaFile: vi.fn(),
}));
const fileFromUrl = vi.hoisted(() => vi.fn());
vi.mock('../lib/imageSlots', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/imageSlots')>()),
  imageFileFromUrl: fileFromUrl,
}));

const COVER = 'https://s3.example/tahti/releases/aino/r1/artwork-a.webp?sig';
const ORIGINAL = {
  originalKey: 'originals/aino/full.jpg',
  originalUrl: 'https://s3.example/tahti/originals/aino/full.jpg?sig',
  crop: { x: 100, y: 50, width: 800, height: 800 },
};

const renderPicker = (upload = vi.fn()) => {
  const onSelect = vi.fn(() => true);
  render(
    <CoverArtPickerDialog
      isOpen
      onClose={vi.fn()}
      label="Artwork"
      value={COVER}
      upload={upload}
      onSelect={onSelect}
    />,
  );
  return { onSelect };
};

describe('CoverArtPickerDialog originals', () => {
  beforeEach(() => {
    originals.fetchImageOriginal.mockResolvedValue(null);
    originals.saveImageOriginal.mockResolvedValue(null);
    originals.linkImageOriginal.mockResolvedValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('keeps the picked original with its crop after an upload', async () => {
    const upload = vi.fn(async () => ({
      ok: true as const,
      data: {
        url: 'https://s3.example/new.webp',
        key: 'releases/aino/r1/b.webp',
      },
    }));
    const { onSelect } = renderPicker(upload);
    const picked = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    act(() => {
      fireEvent.change(
        document.querySelector('input[type="file"]') as HTMLInputElement,
        { target: { files: [picked] } },
      );
    });
    await confirmImageCrop();
    await waitFor(() => expect(onSelect).toHaveBeenCalled());
    expect(originals.saveImageOriginal).toHaveBeenCalledWith(
      'releases/aino/r1/b.webp',
      picked,
      { x: 10, y: 20, width: 300, height: 300 },
    );
    expect(screen.queryByTestId('cover-art-recrop')).toBeNull();
  });

  it('re-crops the kept original from its saved crop', async () => {
    originals.fetchImageOriginal.mockResolvedValue(ORIGINAL);
    fileFromUrl.mockResolvedValue(
      new File(['x'], 'full.jpg', { type: 'image/jpeg' }),
    );
    const upload = vi.fn(async () => ({
      ok: true as const,
      data: {
        url: 'https://s3.example/c.webp',
        key: 'releases/aino/r1/c.webp',
      },
    }));
    const { onSelect } = renderPicker(upload);
    fireEvent.click(await screen.findByTestId('cover-art-recrop'));
    const dialog = await screen.findByTestId('crop-dialog');
    expect(dialog.getAttribute('data-file')).toBe('full.jpg');
    expect(JSON.parse(dialog.getAttribute('data-initial-crop')!)).toEqual(
      ORIGINAL.crop,
    );
    await confirmImageCrop();
    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith(
        'https://s3.example/c.webp',
        'upload',
      ),
    );
    expect(fileFromUrl).toHaveBeenCalledWith(ORIGINAL.originalUrl);
    expect(originals.linkImageOriginal).toHaveBeenCalledWith(
      'releases/aino/r1/c.webp',
      ORIGINAL.originalKey,
      { x: 10, y: 20, width: 300, height: 300 },
    );
    expect(originals.saveImageOriginal).not.toHaveBeenCalled();
  });
});
