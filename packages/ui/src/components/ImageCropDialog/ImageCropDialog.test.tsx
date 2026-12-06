import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { expectFocusReturns } from '../../test/focusReturn';
import {
  applyGesture,
  clampRect,
  defaultCrop,
  drawRect,
  fitOutputSize,
  fitWithin,
  isSoftCrop,
  largestCrop,
  minCropSize,
  moveRect,
  resizeRect,
  zoomRect,
} from './cropMath';
import { encodeImageRegion, fallbackImageType } from './encodeImage';
import { ImageCropDialog, ImageCropDialogProps } from './ImageCropDialog';

const labels = {
  title: 'Crop banner',
  smallArea: 'Small area',
  cancel: 'Cancel',
  confirm: 'Use image',
  reset: 'Reset',
  remove: 'Remove image',
  replace: 'Upload a new image',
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

const pointer = (
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  x: number,
  y: number,
) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  Object.defineProperty(event, 'pointerType', { value: 'touch' });
  act(() => {
    target.dispatchEvent(event);
  });
};

const measureFrame = () => {
  const frame = screen.getByTestId('image-crop-frame');
  Object.defineProperty(frame, 'clientWidth', { value: 600 });
  frame.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 600, height: 400 }) as DOMRect;
  return frame;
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
    expect(screen.queryByRole('slider')).toBeNull();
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

  it('returns focus to the opener on close', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open crop
          </button>
          <ImageCropDialog
            isOpen={open}
            file={file}
            aspect={3}
            maxOutputSize={1800}
            labels={labels}
            onCancel={() => {
              onCancel();
              setOpen(false);
            }}
            onCrop={vi.fn()}
          />
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open crop' });
    await user.click(opener);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await expectFocusReturns(opener, async () => {
      await user.keyboard('{Escape}');
    });
    expect(onCancel).toHaveBeenCalled();
  });

  it('dims the corners for a round crop once the image loads', () => {
    renderDialog({ aspect: 1, shape: 'round' });
    expect(screen.queryByTestId('image-crop-round-mask')).toBeNull();
    loadImage(800, 800);
    expect(screen.getByTestId('image-crop-round-mask')).toBeInTheDocument();
  });

  it('shows the default area, then resizes and resets from the keyboard', async () => {
    const user = userEvent.setup();
    renderDialog();
    loadImage(1200, 800);
    const area = screen.getByTestId('image-crop-area');
    expect(area.style.width).toBe('65%');
    screen.getByRole('group', { name: 'Crop banner' }).focus();
    await user.keyboard('++');
    const zoomed = parseFloat(area.style.width);
    expect(zoomed).toBeLessThan(65);
    await user.keyboard('-');
    expect(parseFloat(area.style.width)).toBeGreaterThan(zoomed);
    await user.keyboard('{ArrowLeft}');
    expect(parseFloat(area.style.left)).toBeLessThan(
      (100 - parseFloat(area.style.width)) / 2,
    );
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(area.style.width).toBe('65%');
    expect(parseFloat(area.style.left)).toBeCloseTo(17.5);
  });

  it('draws a new area with the pointer', () => {
    renderDialog({ aspect: 'source' });
    loadImage(1200, 800);
    const frame = measureFrame();
    const area = screen.getByTestId('image-crop-area');
    pointer(frame, 'pointerdown', 20, 20);
    pointer(frame, 'pointermove', 320, 220);
    pointer(frame, 'pointerup', 0, 0);
    expect(parseFloat(area.style.left)).toBeCloseTo(3.3333);
    expect(area.style.width).toBe('50%');
    expect(area.style.height).toBe('50%');
  });

  it('moves the area by dragging inside it', () => {
    renderDialog({ aspect: 'source' });
    loadImage(1200, 800);
    const frame = measureFrame();
    const area = screen.getByTestId('image-crop-area');
    const before = parseFloat(area.style.left);
    pointer(area, 'pointerdown', 300, 200);
    pointer(frame, 'pointermove', 330, 200);
    pointer(frame, 'pointerup', 0, 0);
    expect(parseFloat(area.style.left)).toBeCloseTo(before + 5);
  });

  it('resizes from a handle and keeps the locked aspect', () => {
    renderDialog({ aspect: 3 });
    loadImage(1200, 800);
    const frame = measureFrame();
    const area = screen.getByTestId('image-crop-area');
    const handle = frame.querySelector('[data-crop-handle="se"]') as Element;
    pointer(handle, 'pointerdown', 500, 300);
    pointer(frame, 'pointermove', 560, 300);
    pointer(frame, 'pointerup', 0, 0);
    const width = (parseFloat(area.style.width) / 100) * 1200;
    const height = (parseFloat(area.style.height) / 100) * 800;
    expect(width / height).toBeCloseTo(3);
    expect(parseFloat(area.style.width)).toBeGreaterThan(65);
  });

  it('warns when the picked area is small for the slot', () => {
    renderDialog({ aspect: 'source' });
    loadImage(1200, 800);
    expect(screen.queryByTestId('image-crop-warning')).toBeNull();
    const frame = measureFrame();
    pointer(frame, 'pointerdown', 10, 10);
    pointer(frame, 'pointermove', 110, 110);
    pointer(frame, 'pointerup', 0, 0);
    expect(screen.getByTestId('image-crop-warning')).toHaveTextContent(
      'Small area',
    );
  });

  it('shows the trash and upload icons only when asked', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onReplace = vi.fn();
    const { unmount } = renderDialog();
    expect(screen.queryByRole('button', { name: 'Remove image' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Upload a new image' }),
    ).toBeNull();
    unmount();
    renderDialog({ onRemove, onReplace });
    await user.click(screen.getByRole('button', { name: 'Remove image' }));
    await user.click(
      screen.getByRole('button', { name: 'Upload a new image' }),
    );
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onReplace).toHaveBeenCalledTimes(1);
  });

  it('opens on the whole image with an initial coverage of 1', () => {
    renderDialog({ aspect: 'source', initialCoverage: 1 });
    loadImage(1200, 800);
    const area = screen.getByTestId('image-crop-area');
    expect(area.style.width).toBe('100%');
    expect(area.style.height).toBe('100%');
  });

  it('opens on a saved crop, kept inside the image', () => {
    renderDialog({
      aspect: 1,
      initialCrop: { x: 900, y: 100, width: 600, height: 600 },
    });
    loadImage(1200, 800);
    const area = screen.getByTestId('image-crop-area');
    expect(area.style.left).toBe('50%');
    expect(area.style.top).toBe('12.5%');
    expect(area.style.width).toBe('50%');
    expect(area.style.height).toBe('75%');
  });

  it('keeps every handle inside the frame at full coverage', () => {
    renderDialog({ aspect: 'source', initialCoverage: 1 });
    loadImage(1200, 800);
    const corner = screen
      .getByTestId('image-crop-frame')
      .querySelector('[data-crop-handle="se"]') as HTMLElement;
    expect(corner.style.transform).toBe('translate(-100%, -100%)');
  });

  it('disables every action while busy', () => {
    renderDialog({ busy: true, onRemove: vi.fn(), onReplace: vi.fn() });
    loadImage(1200, 800);
    for (const name of [
      'Remove image',
      'Upload a new image',
      'Reset',
      'Use image',
    ]) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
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
    expect(onCrop.mock.calls[0][1]).toEqual({
      x: 210,
      y: 270,
      width: 780,
      height: 260,
    });
    expect(drawImage).toHaveBeenCalledWith(
      expect.anything(),
      210,
      270,
      780,
      260,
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

  it('finds the largest crop for an aspect', () => {
    expect(largestCrop(landscape, 3)).toEqual({ width: 1200, height: 400 });
    expect(largestCrop(landscape, 1)).toEqual({ width: 800, height: 800 });
    expect(largestCrop(portrait, 16 / 9)).toEqual({
      width: 600,
      height: 337.5,
    });
    expect(largestCrop(landscape, null)).toEqual(landscape);
  });

  it('keeps a minimum crop that respects the aspect', () => {
    expect(minCropSize(landscape, null)).toEqual({ width: 32, height: 32 });
    const min = minCropSize(landscape, 3);
    expect(min.width / min.height).toBeCloseTo(3);
    expect(min.height).toBeGreaterThanOrEqual(32 - 1e-9);
  });

  it('starts from a centred default area', () => {
    expect(defaultCrop(landscape, 3)).toEqual({
      x: 210,
      y: 270,
      width: 780,
      height: 260,
    });
    const free = defaultCrop(landscape, null);
    expect(free.x + free.width / 2).toBeCloseTo(600);
    expect(free.y + free.height / 2).toBeCloseTo(400);
  });

  it('clamps a rect inside the image', () => {
    expect(
      clampRect({ x: -50, y: 900, width: 300, height: 200 }, landscape),
    ).toEqual({ x: 0, y: 600, width: 300, height: 200 });
    expect(
      clampRect({ x: 0, y: 0, width: 5000, height: 5000 }, landscape),
    ).toEqual({ x: 0, y: 0, width: 1200, height: 800 });
  });

  it('moves a rect and stops at the edge', () => {
    const rect = { x: 100, y: 100, width: 300, height: 200 };
    expect(moveRect(rect, 50, -500, landscape)).toEqual({
      x: 150,
      y: 0,
      width: 300,
      height: 200,
    });
  });

  it('zooms about the centre within the limits', () => {
    const rect = { x: 300, y: 200, width: 600, height: 400 };
    expect(zoomRect(rect, 0.5, landscape, 1.5)).toEqual({
      x: 450,
      y: 300,
      width: 300,
      height: 200,
    });
    const out = zoomRect(rect, 10, landscape, 1.5);
    expect(out.width).toBeCloseTo(1200);
    expect(out.height).toBeCloseTo(800);
    const tiny = zoomRect(rect, 0.0001, landscape, 1.5);
    expect(tiny.width).toBeGreaterThanOrEqual(32 * 1.5 - 1e-9);
  });

  it('resizes a corner against the opposite corner', () => {
    const rect = { x: 100, y: 100, width: 300, height: 200 };
    expect(resizeRect(rect, 'se', { x: 700, y: 500 }, landscape, null)).toEqual(
      { x: 100, y: 100, width: 600, height: 400 },
    );
    expect(resizeRect(rect, 'nw', { x: 0, y: 0 }, landscape, null)).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 300,
    });
  });

  it('does not flip or collapse a resized rect', () => {
    const rect = { x: 100, y: 100, width: 300, height: 200 };
    const r = resizeRect(rect, 'se', { x: 0, y: 0 }, landscape, null);
    expect(r.x).toBe(100);
    expect(r.width).toBe(32);
    expect(r.height).toBe(32);
  });

  it('keeps the aspect when resizing with a lock', () => {
    const rect = { x: 100, y: 100, width: 300, height: 100 };
    for (const handle of [
      'nw',
      'ne',
      'se',
      'sw',
      'e',
      'w',
      'n',
      's',
    ] as const) {
      const r = resizeRect(rect, handle, { x: 700, y: 600 }, landscape, 3);
      expect(r.width / r.height).toBeCloseTo(3);
      expect(r.x).toBeGreaterThanOrEqual(-1e-9);
      expect(r.y).toBeGreaterThanOrEqual(-1e-9);
      expect(r.x + r.width).toBeLessThanOrEqual(1200 + 1e-9);
      expect(r.y + r.height).toBeLessThanOrEqual(800 + 1e-9);
    }
  });

  it('resizes an edge on one axis for a free rect', () => {
    const rect = { x: 100, y: 100, width: 300, height: 200 };
    expect(resizeRect(rect, 'e', { x: 600, y: 999 }, landscape, null)).toEqual({
      x: 100,
      y: 100,
      width: 500,
      height: 200,
    });
    expect(resizeRect(rect, 'n', { x: 0, y: 40 }, landscape, null)).toEqual({
      x: 100,
      y: 40,
      width: 300,
      height: 260,
    });
  });

  it('draws a rect in any direction from the anchor', () => {
    const anchor = { x: 600, y: 400 };
    expect(drawRect(anchor, { x: 800, y: 500 }, landscape, null)).toEqual({
      x: 600,
      y: 400,
      width: 200,
      height: 100,
    });
    expect(drawRect(anchor, { x: 500, y: 300 }, landscape, null)).toEqual({
      x: 500,
      y: 300,
      width: 100,
      height: 100,
    });
  });

  it('draws within the image and with the locked aspect', () => {
    const r = drawRect({ x: 1000, y: 700 }, { x: 5000, y: 5000 }, landscape, 3);
    expect(r.width / r.height).toBeCloseTo(3);
    expect(r.x + r.width).toBeLessThanOrEqual(1200 + 1e-9);
    expect(r.y + r.height).toBeLessThanOrEqual(800 + 1e-9);
    const tiny = drawRect({ x: 100, y: 100 }, { x: 101, y: 101 }, landscape, 1);
    expect(tiny.width).toBeGreaterThanOrEqual(32);
    expect(tiny.width).toBe(tiny.height);
  });

  it('applies each gesture kind', () => {
    const start = { x: 100, y: 100, width: 300, height: 200 };
    expect(
      applyGesture(
        { kind: 'move', grab: { x: 200, y: 200 }, start },
        { x: 250, y: 230 },
        landscape,
        null,
      ),
    ).toEqual({ x: 150, y: 130, width: 300, height: 200 });
    expect(
      applyGesture(
        { kind: 'resize', handle: 'se', start },
        { x: 500, y: 400 },
        landscape,
        null,
      ),
    ).toEqual({ x: 100, y: 100, width: 400, height: 300 });
    expect(
      applyGesture(
        { kind: 'draw', anchor: { x: 0, y: 0 } },
        { x: 100, y: 50 },
        landscape,
        null,
      ),
    ).toEqual({ x: 0, y: 0, width: 100, height: 50 });
  });

  it('flags a crop with a short long edge as soft', () => {
    expect(isSoftCrop({ x: 0, y: 0, width: 300, height: 200 })).toBe(true);
    expect(isSoftCrop({ x: 0, y: 0, width: 500, height: 100 })).toBe(false);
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
