import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmImageCrop } from '../../test/imageCropMock';
import { BackdropUploadButton } from '../BackdropUploadButton';
import { ImageUploadField } from '../ImageUploadField';
import { RoundImageUploadButton } from '../RoundImageUploadButton';
import { ImageEditDialog } from './ImageEditDialog';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../../test/imageCropMock'))
    .MockImageCropDialog,
}));

const originals = vi.hoisted(() => ({
  fetchImageOriginal: vi.fn(),
  saveImageOriginal: vi.fn(),
  linkImageOriginal: vi.fn(),
}));
vi.mock('../../api/image-originals', () => originals);

const uploadUserMediaFile = vi.hoisted(() => vi.fn());
vi.mock('../../api/user-media', () => ({ uploadUserMediaFile }));

const fileFromUrl = vi.hoisted(() => vi.fn());
vi.mock('../../lib/imageSlots', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/imageSlots')>()),
  imageFileFromUrl: fileFromUrl,
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const IMAGE = 'https://cdn.example/media/aino/a.webp';
const ORIGINAL = {
  originalKey: 'originals/aino/full.jpg',
  originalUrl: 'https://s3.example/tahti/originals/aino/full.jpg?sig',
  crop: { x: 100, y: 50, width: 800, height: 400 },
};
const NEW_CROP = { x: 10, y: 20, width: 300, height: 300 };
const STORED = {
  ok: true as const,
  data: {
    url: 'https://cdn.example/media/aino/b.webp',
    key: 'media/aino/b.webp',
  },
};

const fields = [
  {
    name: 'RoundImageUploadButton',
    preview: 'Preview avatar',
    render: (onChange: (url: string) => void) =>
      render(
        <RoundImageUploadButton
          label="Avatar"
          value={IMAGE}
          onChange={onChange}
          upload={uploadUserMediaFile}
        />,
      ),
  },
  {
    name: 'BackdropUploadButton',
    preview: 'Preview backdrop',
    render: (onChange: (url: string) => void) =>
      render(
        <BackdropUploadButton
          label="Backdrop"
          value={IMAGE}
          onChange={onChange}
          upload={uploadUserMediaFile}
        />,
      ),
  },
  {
    name: 'ImageUploadField',
    preview: 'Preview: Banner',
    render: (onChange: (url: string) => void) =>
      render(
        <ImageUploadField
          label="Banner"
          description="JPEG or PNG"
          value={IMAGE}
          onChange={onChange}
          slot="wide"
        />,
      ),
  },
];

beforeEach(() => {
  originals.fetchImageOriginal.mockResolvedValue(null);
  originals.saveImageOriginal.mockResolvedValue(null);
  originals.linkImageOriginal.mockResolvedValue(null);
  uploadUserMediaFile.mockResolvedValue(STORED);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe.each(fields)('$name re-crop', ({ preview, render: renderField }) => {
  it('re-crops the kept original from the preview', async () => {
    originals.fetchImageOriginal.mockResolvedValue(ORIGINAL);
    fileFromUrl.mockResolvedValue(
      new File(['x'], 'full.jpg', { type: 'image/jpeg' }),
    );
    const onChange = vi.fn();
    renderField(onChange);

    fireEvent.click(screen.getByRole('button', { name: preview }));
    fireEvent.click(await screen.findByRole('button', { name: 'Re-crop' }));
    const dialog = await screen.findByTestId('crop-dialog');
    expect(originals.fetchImageOriginal).toHaveBeenCalledWith(IMAGE);
    expect(dialog.getAttribute('data-file')).toBe('full.jpg');
    expect(JSON.parse(dialog.getAttribute('data-initial-crop')!)).toEqual(
      ORIGINAL.crop,
    );
    await confirmImageCrop();

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(STORED.data.url));
    expect(originals.linkImageOriginal).toHaveBeenCalledWith(
      STORED.data.key,
      ORIGINAL.originalKey,
      NEW_CROP,
    );
    expect(originals.saveImageOriginal).not.toHaveBeenCalled();
  });

  it('hides Re-crop when no original was kept', async () => {
    renderField(vi.fn());
    fireEvent.click(screen.getByRole('button', { name: preview }));
    await waitFor(() =>
      expect(originals.fetchImageOriginal).toHaveBeenCalledWith(IMAGE),
    );
    expect(screen.queryByRole('button', { name: 'Re-crop' })).toBeNull();
  });
});

describe('RoundImageUploadButton originals', () => {
  it('keeps the picked original after an upload', async () => {
    const onChange = vi.fn();
    render(
      <RoundImageUploadButton
        label="Avatar"
        value={null}
        onChange={onChange}
        upload={uploadUserMediaFile}
      />,
    );
    const picked = new File(['x'], 'me.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(document.querySelector('input[type="file"]')!, {
        target: { files: [picked] },
      });
    });
    await confirmImageCrop();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(STORED.data.url));
    expect(originals.saveImageOriginal).toHaveBeenCalledWith(
      STORED.data.key,
      picked,
      NEW_CROP,
    );
  });

  it('still saves the image when keeping the original fails', async () => {
    originals.saveImageOriginal.mockRejectedValue(new Error('403'));
    const onChange = vi.fn();
    render(
      <RoundImageUploadButton
        label="Avatar"
        value={null}
        onChange={onChange}
        upload={uploadUserMediaFile}
      />,
    );
    await act(async () => {
      fireEvent.change(document.querySelector('input[type="file"]')!, {
        target: {
          files: [new File(['x'], 'me.jpg', { type: 'image/jpeg' })],
        },
      });
    });
    await confirmImageCrop();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(STORED.data.url));
  });
});

describe('ImageEditDialog originals', () => {
  const renderEditor = (onSave = vi.fn()) => {
    render(
      <ImageEditDialog
        isOpen
        url={IMAGE}
        slot="banner"
        onSave={onSave}
        onRemove={vi.fn()}
        onReplace={vi.fn()}
        onClose={vi.fn()}
        onUnavailable={vi.fn()}
      />,
    );
    return onSave;
  };

  it('opens the kept original at its saved crop and links the new crop', async () => {
    originals.fetchImageOriginal.mockResolvedValue(ORIGINAL);
    fileFromUrl.mockResolvedValue(
      new File(['x'], 'full.jpg', { type: 'image/jpeg' }),
    );
    const onSave = renderEditor();
    const dialog = await screen.findByTestId('crop-dialog');
    expect(fileFromUrl).toHaveBeenCalledWith(ORIGINAL.originalUrl);
    expect(JSON.parse(dialog.getAttribute('data-initial-crop')!)).toEqual(
      ORIGINAL.crop,
    );
    await confirmImageCrop();
    const [, keep] = onSave.mock.calls[0]!;
    await keep('avatars/aino/backdrop-b.webp');
    expect(originals.linkImageOriginal).toHaveBeenCalledWith(
      'avatars/aino/backdrop-b.webp',
      ORIGINAL.originalKey,
      NEW_CROP,
    );
  });

  it('edits the stored image and keeps it as the original when none was kept', async () => {
    const stored = new File(['x'], 'a.webp', { type: 'image/webp' });
    fileFromUrl.mockResolvedValue(stored);
    const onSave = renderEditor();
    const dialog = await screen.findByTestId('crop-dialog');
    expect(fileFromUrl).toHaveBeenCalledWith(IMAGE);
    expect(dialog.getAttribute('data-initial-crop')).toBeNull();
    await confirmImageCrop();
    const [, keep] = onSave.mock.calls[0]!;
    await keep('avatars/aino/backdrop-b.webp');
    expect(originals.saveImageOriginal).toHaveBeenCalledWith(
      'avatars/aino/backdrop-b.webp',
      stored,
      NEW_CROP,
    );
  });

  it('falls back to the stored image when the original cannot load', async () => {
    originals.fetchImageOriginal.mockResolvedValue(ORIGINAL);
    const stored = new File(['x'], 'a.webp', { type: 'image/webp' });
    fileFromUrl.mockImplementation(async (url: string) =>
      url === IMAGE ? stored : null,
    );
    renderEditor();
    const dialog = await screen.findByTestId('crop-dialog');
    expect(dialog.getAttribute('data-file')).toBe('a.webp');
    expect(dialog.getAttribute('data-initial-crop')).toBeNull();
  });
});
