import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  IMAGE_SLOTS,
  imageFileFromBlob,
  isCroppableImage,
  KEEP_ORIGINAL_MAX_BYTES,
  scaleImageFile,
} from './imageSlots';

const fileOf = (name: string, type: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type });

const stubBitmap = (width: number, height: number) => {
  const close = vi.fn();
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(async () => ({ width, height, close })),
  );
  return close;
};

const stubCanvas = () => {
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback, type) => callback(new Blob(['x'], { type })),
  );
  return drawImage;
};

describe('imageSlots', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps every fixed crop no larger than its long-edge cap', () => {
    for (const preset of Object.values(IMAGE_SLOTS)) {
      expect(preset.maxEdge).toBeGreaterThan(0);
      expect(preset.maxEdge).toBeLessThanOrEqual(2400);
    }
    expect(IMAGE_SLOTS.avatar).toMatchObject({ aspect: 1, shape: 'round' });
    expect(IMAGE_SLOTS.banner.aspect).toBe(3);
  });

  it('crops only the types the media API stores', () => {
    expect(isCroppableImage(fileOf('a.jpg', 'image/jpeg'))).toBe(true);
    expect(isCroppableImage(fileOf('a.png', 'image/png'))).toBe(true);
    expect(isCroppableImage(fileOf('a.webp', ''))).toBe(true);
    expect(isCroppableImage(fileOf('a.gif', 'image/gif'))).toBe(false);
    expect(isCroppableImage(fileOf('a.svg', 'image/svg+xml'))).toBe(false);
  });

  it('names the encoded file after the source with the new extension', () => {
    const source = fileOf('my.cover.png', 'image/png');
    expect(
      imageFileFromBlob(source, new Blob(['x'], { type: 'image/webp' })),
    ).toMatchObject({ name: 'my.cover.webp', type: 'image/webp' });
    expect(
      imageFileFromBlob(source, new Blob(['x'], { type: 'image/jpeg' })).name,
    ).toBe('my.cover.jpg');
  });

  it('returns the file untouched when it cannot be decoded here', async () => {
    const gif = fileOf('a.gif', 'image/gif');
    expect(await scaleImageFile(gif, 'photo')).toBe(gif);
    vi.stubGlobal('createImageBitmap', undefined);
    const jpeg = fileOf('a.jpg', 'image/jpeg');
    expect(await scaleImageFile(jpeg, 'photo')).toBe(jpeg);
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => {
        throw new Error('broken');
      }),
    );
    expect(await scaleImageFile(jpeg, 'photo')).toBe(jpeg);
  });

  it('keeps a small image that already fits', async () => {
    const close = stubBitmap(1200, 900);
    const file = fileOf('a.jpg', 'image/jpeg', 1000);
    expect(await scaleImageFile(file, 'photo')).toBe(file);
    expect(close).toHaveBeenCalled();
  });

  it('scales a huge image down to the long-edge cap as WebP', async () => {
    const close = stubBitmap(6000, 4000);
    const drawImage = stubCanvas();
    const scaled = await scaleImageFile(
      fileOf('big.jpg', 'image/jpeg'),
      'photo',
    );
    expect(scaled).toMatchObject({ name: 'big.webp', type: 'image/webp' });
    expect(drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      6000,
      4000,
      0,
      0,
      2400,
      1600,
    );
    expect(close).toHaveBeenCalled();
  });

  it('re-encodes a heavy file even when its dimensions fit', async () => {
    stubBitmap(1000, 1000);
    stubCanvas();
    const heavy = fileOf('heavy.png', 'image/png', KEEP_ORIGINAL_MAX_BYTES + 1);
    expect((await scaleImageFile(heavy, 'photo')).type).toBe('image/webp');
  });
});
