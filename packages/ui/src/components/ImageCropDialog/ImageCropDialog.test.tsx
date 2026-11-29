import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clampCenter,
  clampZoom,
  coverScale,
  cropSize,
  fitOutputSize,
  fitWithin,
  panCenter,
  sourceRect,
} from './cropMath';
import { encodeImageRegion, fallbackImageType } from './encodeImage';
import { ImageCropDialog, ImageCropDialogProps } from './ImageCropDialog';

const labels = {
  title: 'Crop banner',
  zoom: 'Zoom',
  cancel: 'Cancel',
  confirm: 'Use image',
  reset: 'Reset',
  description: 'Drag to choose the visible area.',
};

const file = new File(['x'], 'banner.png', { type: 'image/png' });

const renderDialog = (props: Partial<ImageCropDialogProps> = {}) =>
  render(
    <ImageCropDialog
      isOpen
      file={file}
      aspect={3}
      maxOutputSize={1800}
      labels={labels}
      onCancel={vi.fn()}
      onCrop={vi.fn()}
      {...props}
    />,
  );

const loadImage = (width: number, height: number) => {
  const img = screen
    .getByTestId('image-crop-frame')
    .querySelector('img') as HTMLImageElement;
  Object.defineProperty(img, 'naturalWidth', { value: width });
  Object.defineProperty(img, 'naturalHeight', { value: height });
  fireEvent.load(img);
};

describe('ImageCropDialog', () => {
  const createObjectURL = vi.fn(() => 'blob:banner');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('renders every label', () => {
    renderDialog();
    expect(screen.getByText('Crop banner')).toBeInTheDocument();
    expect(
      screen.getByText('Drag to choose the visible area.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Zoom' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Crop banner' })).toHaveAttribute(
      'tabindex',
      '0',
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Use image' }),
    ).toBeInTheDocument();
  });

  it('disables Confirm until the image has loaded', () => {
    renderDialog();
    expect(screen.getByRole('button', { name: 'Use image' })).toBeDisabled();
    loadImage(1200, 800);
    expect(screen.getByRole('button', { name: 'Use image' })).toBeEnabled();
  });

  it('calls onCancel from the Cancel button', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderDialog({ onCancel });
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('creates an object URL for the file and revokes it on unmount', () => {
    const { unmount } = renderDialog();
    expect(createObjectURL).toHaveBeenCalledWith(file);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:banner');
  });

  it('revokes the previous object URL when the file changes', () => {
    const { rerender } = renderDialog();
    const next = new File(['y'], 'other.jpg', { type: 'image/jpeg' });
    rerender(
      <ImageCropDialog
        isOpen
        file={next}
        aspect={3}
        maxOutputSize={1800}
        labels={labels}
        onCancel={vi.fn()}
        onCrop={vi.fn()}
      />,
    );
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:banner');
    expect(createObjectURL).toHaveBeenLastCalledWith(next);
  });
});

describe('ImageCropDialog behaviour', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:banner');
    URL.revokeObjectURL = vi.fn();
  });

  it('dims the corners for a round crop once the image loads', () => {
    renderDialog({ aspect: 1, shape: 'round' });
    expect(screen.queryByTestId('image-crop-round-mask')).toBeNull();
    loadImage(800, 800);
    expect(screen.getByTestId('image-crop-round-mask')).toBeInTheDocument();
  });

  it('zooms with the keyboard and resets to the whole image', async () => {
    const user = userEvent.setup();
    renderDialog();
    loadImage(1200, 800);
    const slider = screen.getByRole('slider', { name: 'Zoom' });
    expect(slider).toHaveAttribute('aria-valuenow', '1');
    screen.getByRole('group', { name: 'Crop banner' }).focus();
    await user.keyboard('++');
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeCloseTo(1.2);
    await user.keyboard('-');
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeCloseTo(1.1);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(slider).toHaveAttribute('aria-valuenow', '1');
  });

  it('keeps the source proportions for a source-aspect crop', () => {
    renderDialog({ aspect: 'source' });
    loadImage(1000, 250);
    expect(screen.getByTestId('image-crop-frame').style.aspectRatio).toBe('4');
  });

  it('reports an image that cannot be decoded', () => {
    const onLoadError = vi.fn();
    renderDialog({ onLoadError });
    const img = screen
      .getByTestId('image-crop-frame')
      .querySelector('img') as HTMLImageElement;
    fireEvent.error(img);
    expect(onLoadError).toHaveBeenCalledTimes(1);
  });

  it('hands the encoded crop to onCrop', async () => {
    const user = userEvent.setup();
    const onCrop = vi.fn();
    const drawImage = vi.fn();
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation((callback, type) =>
        callback(new Blob(['x'], { type })),
      );
    renderDialog({ onCrop, aspect: 3, maxOutputSize: 600 });
    loadImage(1200, 800);
    await user.click(screen.getByRole('button', { name: 'Use image' }));
    expect(onCrop).toHaveBeenCalledTimes(1);
    expect((onCrop.mock.calls[0][0] as Blob).type).toBe('image/webp');
    expect(drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      200,
      1200,
      400,
      0,
      0,
      600,
      200,
    );
    getContext.mockRestore();
    toBlob.mockRestore();
  });
});

describe('encodeImageRegion', () => {
  it('falls back when the browser cannot encode WebP', async () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({
        drawImage: vi.fn(),
      } as unknown as CanvasRenderingContext2D);
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation((callback, type) =>
        callback(
          new Blob(['x'], {
            type: type === 'image/webp' ? 'image/png' : type,
          }),
        ),
      );
    const source = document.createElement('canvas');
    const rect = { x: 0, y: 0, width: 10, height: 10 };
    const size = { width: 10, height: 10 };
    expect(
      (await encodeImageRegion(source, rect, size, 'image/jpeg'))?.type,
    ).toBe('image/jpeg');
    expect(
      (await encodeImageRegion(source, rect, size, 'image/png'))?.type,
    ).toBe('image/png');
    getContext.mockRestore();
    toBlob.mockRestore();
  });

  it('returns null without a 2d context', async () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);
    expect(
      await encodeImageRegion(
        document.createElement('canvas'),
        { x: 0, y: 0, width: 1, height: 1 },
        { width: 1, height: 1 },
        'image/png',
      ),
    ).toBeNull();
    getContext.mockRestore();
  });

  it('keeps transparency-capable sources lossless on fallback', () => {
    expect(fallbackImageType('image/png')).toBe('image/png');
    expect(fallbackImageType('image/webp')).toBe('image/png');
    expect(fallbackImageType('image/jpeg')).toBe('image/jpeg');
    expect(fallbackImageType('')).toBe('image/jpeg');
  });
});

describe('cropMath', () => {
  const landscape = { width: 1200, height: 800 };
  const portrait = { width: 600, height: 900 };

  it('clamps zoom to 1..3', () => {
    expect(clampZoom(0.5)).toBe(1);
    expect(clampZoom(2)).toBe(2);
    expect(clampZoom(5)).toBe(3);
  });

  it('computes the cover scale from the tighter axis', () => {
    expect(coverScale(landscape, { width: 600, height: 200 })).toBe(0.5);
    expect(coverScale(portrait, { width: 300, height: 300 })).toBe(0.5);
    expect(
      coverScale({ width: 100, height: 100 }, { width: 300, height: 100 }),
    ).toBe(3);
  });

  it('uses the full width when the image is taller than the frame aspect', () => {
    expect(cropSize(landscape, 3, 1)).toEqual({ width: 1200, height: 400 });
  });

  it('uses the full height when the image is wider than the frame aspect', () => {
    expect(cropSize({ width: 3000, height: 500 }, 3, 1)).toEqual({
      width: 1500,
      height: 500,
    });
  });

  it('shrinks the crop by the zoom factor and caps it at 3x', () => {
    expect(cropSize(landscape, 3, 2)).toEqual({ width: 600, height: 200 });
    expect(cropSize(landscape, 3, 10)).toEqual({ width: 400, height: 400 / 3 });
  });

  it('keeps the crop centre inside the image', () => {
    const crop = { width: 600, height: 200 };
    expect(clampCenter({ x: 0, y: 0 }, landscape, crop)).toEqual({
      x: 300,
      y: 100,
    });
    expect(clampCenter({ x: 5000, y: 5000 }, landscape, crop)).toEqual({
      x: 900,
      y: 700,
    });
    expect(clampCenter({ x: 500, y: 400 }, landscape, crop)).toEqual({
      x: 500,
      y: 400,
    });
  });

  it('pins the centre on an axis the crop fully covers', () => {
    expect(
      clampCenter({ x: 0, y: 0 }, landscape, { width: 1200, height: 400 }),
    ).toEqual({ x: 600, y: 200 });
  });

  it('returns the centred source rect at cover zoom', () => {
    expect(sourceRect(landscape, 3, 1, { x: 600, y: 400 })).toEqual({
      x: 0,
      y: 200,
      width: 1200,
      height: 400,
    });
  });

  it('returns a clamped source rect for an out-of-range pan', () => {
    expect(sourceRect(landscape, 3, 1, { x: 0, y: 10_000 })).toEqual({
      x: 0,
      y: 400,
      width: 1200,
      height: 400,
    });
    expect(sourceRect(landscape, 3, 2, { x: 10_000, y: -10 })).toEqual({
      x: 600,
      y: 0,
      width: 600,
      height: 200,
    });
  });

  it('keeps every source rect inside the image', () => {
    for (const zoom of [1, 1.5, 2.25, 3]) {
      for (const center of [
        { x: -100, y: -100 },
        { x: 600, y: 400 },
        { x: 2000, y: 2000 },
      ]) {
        const r = sourceRect(portrait, 3, zoom, center);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width).toBeLessThanOrEqual(portrait.width + 1e-9);
        expect(r.y + r.height).toBeLessThanOrEqual(portrait.height + 1e-9);
        expect(r.width / r.height).toBeCloseTo(3);
      }
    }
  });

  it('pans opposite to the drag, in image pixels', () => {
    const crop = { width: 600, height: 200 };
    expect(
      panCenter({ x: 600, y: 400 }, 50, -20, 0.5, landscape, crop),
    ).toEqual({ x: 500, y: 440 });
  });

  it('clamps a pan at the image edge', () => {
    const crop = { width: 600, height: 200 };
    expect(
      panCenter({ x: 600, y: 400 }, 10_000, 10_000, 1, landscape, crop),
    ).toEqual({ x: 300, y: 100 });
  });

  it('caps the output width and keeps the aspect', () => {
    expect(fitOutputSize({ width: 3000, height: 1000 }, 3, 1800)).toEqual({
      width: 1800,
      height: 600,
    });
    expect(fitOutputSize({ width: 4000, height: 2250 }, 16 / 9, 1000)).toEqual({
      width: 1000,
      height: 563,
    });
  });

  it('caps the long edge of a portrait crop', () => {
    expect(fitOutputSize({ width: 1000, height: 4000 }, 0.25, 2000)).toEqual({
      width: 500,
      height: 2000,
    });
  });

  it('never scales a small crop up', () => {
    expect(fitOutputSize({ width: 320.4, height: 320.4 }, 1, 1400)).toEqual({
      width: 320,
      height: 320,
    });
  });

  it('fits an image inside bounds without upscaling', () => {
    expect(
      fitWithin({ width: 4000, height: 3000 }, { width: 2000, height: 2000 }),
    ).toEqual({ width: 2000, height: 1500 });
    expect(
      fitWithin({ width: 1000, height: 5000 }, { width: 2000, height: 2000 }),
    ).toEqual({ width: 400, height: 2000 });
    expect(
      fitWithin({ width: 300, height: 200 }, { width: 2000, height: 2000 }),
    ).toEqual({ width: 300, height: 200 });
  });
});
