import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { Button, ImageCropDialog } from '@tahti-player/ui';

import { findDialog } from './tahti-web/_lib/play';

const createSampleImage = (
  width: number,
  height: number,
  type: 'image/png' | 'image/jpeg',
) =>
  new Promise<File>((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('2d canvas unavailable'));
      return;
    }
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#ff6b6b');
    gradient.addColorStop(0.5, '#ffd93d');
    gradient.addColorStop(1, '#4d96ff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= width; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 100) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#000';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAMPLE', width / 2, height / 2);
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not encode sample image'));
        return;
      }
      const ext = type === 'image/png' ? 'png' : 'jpg';
      resolve(new File([blob], `sample.${ext}`, { type }));
    }, type);
  });

const labels = {
  title: 'Crop banner',
  smallArea: 'This area is small and may look soft.',
  cancel: 'Cancel',
  confirm: 'Use image',
  reset: 'Reset',
  remove: 'Remove image',
  replace: 'Upload a new image',
  description:
    'Drag on the image to draw the area, drag its handles to resize it.',
};

type StoryArgs = {
  aspect: number | 'source';
  maxOutputSize: number;
  shape?: 'rect' | 'round';
  initialCoverage?: number;
  editing?: boolean;
  sourceType: 'image/png' | 'image/jpeg';
  sourceWidth: number;
  sourceHeight: number;
  onCrop: (blob: Blob) => void;
  onCancel: () => void;
};

const CropDemo = ({
  aspect,
  maxOutputSize,
  shape,
  initialCoverage,
  editing = false,
  sourceType,
  sourceWidth,
  sourceHeight,
  onCrop,
  onCancel,
}: StoryArgs) => {
  const [file, setFile] = useState<File | null>(null);
  const [isOpen, setIsOpen] = useState(true);
  const [result, setResult] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void createSampleImage(sourceWidth, sourceHeight, sourceType).then(
      (next) => {
        if (!cancelled) {
          setFile(next);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [sourceWidth, sourceHeight, sourceType]);

  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setIsOpen(true)}>Crop sample image</Button>
      {result && (
        <p className="text-foreground-secondary text-sm" data-testid="result">
          {result}
        </p>
      )}
      {size && (
        <p className="text-foreground-secondary text-sm" data-testid="size">
          {size}
        </p>
      )}
      <ImageCropDialog
        isOpen={isOpen}
        file={file}
        aspect={aspect}
        maxOutputSize={maxOutputSize}
        shape={shape}
        initialCoverage={initialCoverage}
        onRemove={editing ? () => setIsOpen(false) : undefined}
        onReplace={editing ? () => setIsOpen(false) : undefined}
        labels={labels}
        onCancel={() => {
          onCancel();
          setIsOpen(false);
        }}
        onCrop={(blob) => {
          onCrop(blob);
          setResult(`${blob.type}, ${Math.round(blob.size / 1024)} KB`);
          void createImageBitmap(blob).then((bitmap) => {
            setSize(`${bitmap.width}x${bitmap.height}`);
            bitmap.close();
          });
          setIsOpen(false);
        }}
      />
    </div>
  );
};

const meta = {
  title: 'Components/ImageCropDialog',
  component: CropDemo,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    aspect: 3,
    maxOutputSize: 1800,
    sourceType: 'image/png',
    sourceWidth: 1200,
    sourceHeight: 800,
    onCrop: fn(),
    onCancel: fn(),
  },
} satisfies Meta<typeof CropDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Banner: Story = {
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    dialog.getByRole('group', { name: 'Crop banner' }).focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}');
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    const blob = (args.onCrop as ReturnType<typeof fn>).mock
      .calls[0][0] as Blob;
    await expect(blob.type).toBe('image/webp');
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-testid="size"]'),
      ).toHaveTextContent('780x260'),
    );
  },
};

export const JpegPortraitSource: Story = {
  args: {
    sourceType: 'image/jpeg',
    sourceWidth: 800,
    sourceHeight: 1200,
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    const blob = (args.onCrop as ReturnType<typeof fn>).mock
      .calls[0][0] as Blob;
    await expect(blob.type).toBe('image/webp');
  },
};

export const Square: Story = {
  args: { aspect: 1, maxOutputSize: 600 },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
  },
};

/** Profile pictures: a round preview mask over a square crop, scaled down
 * to the slot's 800 px cap. */
export const RoundAvatar: Story = {
  args: {
    aspect: 1,
    maxOutputSize: 800,
    shape: 'round',
    sourceWidth: 2400,
    sourceHeight: 1600,
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    await expect(dialog.getByTestId('image-crop-round-mask')).toBeVisible();
    const area = dialog.getByTestId('image-crop-area');
    const initial = area.style.width;
    dialog.getByRole('group', { name: 'Crop banner' }).focus();
    await userEvent.keyboard('+++');
    await waitFor(() =>
      expect(parseFloat(area.style.width)).toBeLessThan(parseFloat(initial)),
    );
    await userEvent.click(dialog.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(area.style.width).toBe(initial));
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-testid="size"]'),
      ).toHaveTextContent('800x800'),
    );
  },
};

/** Logos keep their own proportions: the area is a free-form rectangle. */
export const SourceAspect: Story = {
  args: {
    aspect: 'source',
    maxOutputSize: 1200,
    sourceWidth: 1600,
    sourceHeight: 400,
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    await expect(
      dialog.getByTestId('image-crop-frame').style.aspectRatio,
    ).toMatch(/^4( \/ 1)?$/);
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-testid="size"]'),
      ).toHaveTextContent('1040x260'),
    );
  },
};

const frameCoords = (frame: HTMLElement, fx: number, fy: number) => {
  const box = frame.getBoundingClientRect();
  return {
    clientX: box.left + frame.clientLeft + fx * frame.clientWidth,
    clientY: box.top + frame.clientTop + fy * frame.clientHeight,
  };
};

const outputSize = (canvasElement: HTMLElement) => {
  const text =
    canvasElement.querySelector('[data-testid="size"]')?.textContent ?? '';
  const [width, height] = text.split('x').map(Number);
  return { width, height };
};

/** Dragging on an empty part of the image draws a new free-form rectangle. */
export const DrawArea: Story = {
  args: { aspect: 'source', maxOutputSize: 1800 },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    const frame = dialog.getByTestId('image-crop-frame');
    const area = dialog.getByTestId('image-crop-area');
    await userEvent.pointer([
      {
        keys: '[MouseLeft>]',
        target: frame,
        coords: frameCoords(frame, 0.02, 0.02),
      },
      { coords: frameCoords(frame, 0.52, 0.52) },
      { keys: '[/MouseLeft]' },
    ]);
    await waitFor(() =>
      expect(parseFloat(area.style.width)).toBeCloseTo(50, 0),
    );
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(outputSize(canvasElement).width).toBeGreaterThan(0),
    );
    const { width, height } = outputSize(canvasElement);
    await expect(Math.abs(width - 600)).toBeLessThanOrEqual(2);
    await expect(Math.abs(height - 400)).toBeLessThanOrEqual(2);
  },
};

/** Handles resize the area; the slot's 3:1 aspect stays locked. */
export const ResizeHandle: Story = {
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    const frame = dialog.getByTestId('image-crop-frame');
    const area = dialog.getByTestId('image-crop-area');
    const handle = frame.querySelector(
      '[data-crop-handle="se"]',
    ) as HTMLElement;
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: handle },
      { coords: frameCoords(frame, 0.6, 0.6) },
      { keys: '[/MouseLeft]' },
    ]);
    await waitFor(() => expect(parseFloat(area.style.width)).toBeLessThan(65));
    await userEvent.click(confirm);
    await waitFor(() => expect(args.onCrop).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(outputSize(canvasElement).width).toBeGreaterThan(0),
    );
    const { width, height } = outputSize(canvasElement);
    await expect(Math.abs(width / height - 3)).toBeLessThan(0.05);
  },
};

/** A tiny area shows a warning that the picture will look soft. */
export const SmallAreaWarning: Story = {
  args: { aspect: 'source' },
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    await expect(dialog.queryByTestId('image-crop-warning')).toBeNull();
    const frame = dialog.getByTestId('image-crop-frame');
    await userEvent.pointer([
      {
        keys: '[MouseLeft>]',
        target: frame,
        coords: frameCoords(frame, 0.02, 0.02),
      },
      { coords: frameCoords(frame, 0.12, 0.12) },
      { keys: '[/MouseLeft]' },
    ]);
    await expect(await dialog.findByTestId('image-crop-warning')).toBeVisible();
  },
};

/** Editing a stored image: opens on the whole image, with a trash icon to
 * remove it and an upload icon to pick a new one. */
export const EditCurrentImage: Story = {
  args: { editing: true, initialCoverage: 1, aspect: 3, maxOutputSize: 2400 },
  play: async ({ canvasElement, args }) => {
    const dialog = await findDialog(canvasElement, 'Crop banner');
    const confirm = dialog.getByRole('button', { name: 'Use image' });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 5_000 });
    await expect(dialog.getByTestId('image-crop-area').style.width).toBe(
      '100%',
    );
    await expect(
      dialog.getByRole('button', { name: 'Remove image' }),
    ).toBeVisible();
    await userEvent.click(
      dialog.getByRole('button', { name: 'Upload a new image' }),
    );
    await expect(args.onCrop).not.toHaveBeenCalled();
  },
};
