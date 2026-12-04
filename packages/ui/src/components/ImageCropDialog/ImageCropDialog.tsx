import { Trash2Icon, UploadIcon } from 'lucide-react';
import {
  FC,
  KeyboardEvent,
  PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Button } from '../Button';
import { Dialog } from '../Dialog';
import { Tooltip } from '../Tooltip';
import {
  applyGesture,
  clampRect,
  CropGesture,
  CropHandle,
  defaultCrop,
  fitOutputSize,
  isSoftCrop,
  moveRect,
  Point,
  Rect,
  resizeRect,
  Size,
  zoomRect,
} from './cropMath';
import { encodeImageRegion } from './encodeImage';

export type ImageCropDialogLabels = {
  title: string;
  cancel: string;
  confirm: string;
  /** Shows a button that puts the crop area back to its default. */
  reset?: string;
  description?: string;
  /** Shown while the picked area is small for the slot. */
  smallArea?: string;
  /** Tooltip and name of the trash icon; shown with `onRemove`. */
  remove?: string;
  /** Tooltip and name of the upload icon; shown with `onReplace`. */
  replace?: string;
};

export type ImageCropShape = 'rect' | 'round';

export type ImageCropDialogProps = {
  isOpen: boolean;
  file: File | null;
  /** Width / height of the crop area, e.g. 3 for a 3:1 banner, or `source`
   * to draw a free-form rectangle. */
  aspect: number | 'source';
  /** Longest output edge in pixels. A crop smaller than this keeps its own
   * size instead of being scaled up. */
  maxOutputSize: number;
  /** `round` dims the corners to preview a circular avatar; the output is
   * still the full square. */
  shape?: ImageCropShape;
  labels: ImageCropDialogLabels;
  /** Share of the largest fit the area starts at. Use 1 to open on the
   * whole image, e.g. when editing an image that is already cropped. */
  initialCoverage?: number;
  /** Crop area to open on, in pixels of `file`, e.g. the saved crop when
   * re-cropping a kept original. Wins over `initialCoverage`. */
  initialCrop?: Rect | null;
  /** Disables every action, e.g. while the cropped image uploads. */
  busy?: boolean;
  /** Adds a trash icon that asks to remove the image instead of cropping. */
  onRemove?: () => void;
  /** Adds an upload icon that asks to pick a different image. */
  onReplace?: () => void;
  onCancel: () => void;
  /** Receives a WebP, or a PNG/JPEG where the browser cannot encode WebP. */
  onCrop: (blob: Blob, crop: Rect) => void;
  /** The file could not be decoded as an image. */
  onLoadError?: () => void;
};

const KEY_MOVE_FRACTION = 0.01;
const KEY_RESIZE_FRACTION = 0.02;
const KEY_ZOOM_STEP = 1.1;
const WHEEL_ZOOM_RATE = 0.002;
const FRAME_MAX_VIEWPORT_HEIGHT = 55;
const FRAME_FALLBACK_RATIO = 3 / 2;

const KEY_DIRECTIONS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

const HANDLES: ReadonlyArray<{
  id: CropHandle;
  x: 0 | 0.5 | 1;
  y: 0 | 0.5 | 1;
  cursor: string;
}> = [
  { id: 'nw', x: 0, y: 0, cursor: 'cursor-nwse-resize' },
  { id: 'n', x: 0.5, y: 0, cursor: 'cursor-ns-resize' },
  { id: 'ne', x: 1, y: 0, cursor: 'cursor-nesw-resize' },
  { id: 'e', x: 1, y: 0.5, cursor: 'cursor-ew-resize' },
  { id: 'se', x: 1, y: 1, cursor: 'cursor-nwse-resize' },
  { id: 's', x: 0.5, y: 1, cursor: 'cursor-ns-resize' },
  { id: 'sw', x: 0, y: 1, cursor: 'cursor-nesw-resize' },
  { id: 'w', x: 0, y: 0.5, cursor: 'cursor-ew-resize' },
];

const attempt = (action: () => void) => {
  try {
    action();
  } catch {
    return;
  }
};

const DIM = 'shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]';

const useObjectUrl = (file: File | null) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
};

export const ImageCropDialog: FC<ImageCropDialogProps> = ({
  isOpen,
  file,
  aspect: aspectProp,
  maxOutputSize,
  shape = 'rect',
  labels,
  initialCoverage,
  initialCrop,
  busy: externalBusy = false,
  onRemove,
  onReplace,
  onCancel,
  onCrop,
  onLoadError,
}) => {
  const url = useObjectUrl(file);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    gesture: CropGesture;
  } | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [image, setImage] = useState<Size | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [encoding, setEncoding] = useState(false);
  const busy = encoding || externalBusy;

  const aspect = aspectProp === 'source' ? null : aspectProp;
  const imageRatio = image ? image.width / image.height : FRAME_FALLBACK_RATIO;

  useEffect(() => {
    setImage(null);
    setRect(null);
    setEncoding(false);
  }, [url, isOpen]);

  useEffect(() => {
    if (!frame || !rect || !image) {
      return;
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setRect(
        zoomRect(rect, Math.exp(e.deltaY * WHEEL_ZOOM_RATE), image, aspect),
      );
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [frame, rect, image, aspect]);

  const reset = () => {
    if (image) {
      setRect(defaultCrop(image, aspect, initialCoverage));
    }
  };

  const onImageLoad = () => {
    const el = imageRef.current;
    if (!el || !el.naturalWidth || !el.naturalHeight) {
      return;
    }
    const size = { width: el.naturalWidth, height: el.naturalHeight };
    setImage(size);
    setRect(
      initialCrop
        ? clampRect(initialCrop, size)
        : defaultCrop(size, aspect, initialCoverage),
    );
  };

  const toImagePoint = (e: PointerEvent<HTMLDivElement>): Point | null => {
    if (!image) {
      return null;
    }
    const element = e.currentTarget;
    const box = element.getBoundingClientRect();
    const scale = element.clientWidth / image.width;
    if (scale <= 0) {
      return null;
    }
    return {
      x: (e.clientX - box.left - element.clientLeft) / scale,
      y: (e.clientY - box.top - element.clientTop) / scale,
    };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!image || !rect || (e.pointerType === 'mouse' && e.button !== 0)) {
      return;
    }
    const point = toImagePoint(e);
    if (!point) {
      return;
    }
    const target = e.target as HTMLElement;
    const handle = target
      .closest<HTMLElement>('[data-crop-handle]')
      ?.getAttribute('data-crop-handle') as CropHandle | null | undefined;
    let gesture: CropGesture;
    if (handle) {
      gesture = { kind: 'resize', handle, start: rect };
    } else if (target.closest('[data-crop-area]')) {
      gesture = { kind: 'move', grab: point, start: rect };
    } else {
      gesture = { kind: 'draw', anchor: point };
    }
    attempt(() => e.currentTarget.setPointerCapture?.(e.pointerId));
    gestureRef.current = { pointerId: e.pointerId, gesture };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const active = gestureRef.current;
    if (!active || active.pointerId !== e.pointerId || !image) {
      return;
    }
    const point = toImagePoint(e);
    if (point) {
      setRect(applyGesture(active.gesture, point, image, aspect));
    }
  };

  const endGesture = (e: PointerEvent<HTMLDivElement>) => {
    if (gestureRef.current?.pointerId === e.pointerId) {
      gestureRef.current = null;
      attempt(() => e.currentTarget.releasePointerCapture?.(e.pointerId));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!image || !rect) {
      return;
    }
    if (e.key === '+' || e.key === '=' || e.key === '-') {
      e.preventDefault();
      const factor = e.key === '-' ? KEY_ZOOM_STEP : 1 / KEY_ZOOM_STEP;
      setRect(zoomRect(rect, factor, image, aspect));
      return;
    }
    const direction = KEY_DIRECTIONS[e.key];
    if (!direction) {
      return;
    }
    e.preventDefault();
    const longEdge = Math.max(image.width, image.height);
    if (e.shiftKey) {
      const step = Math.max(1, longEdge * KEY_RESIZE_FRACTION);
      setRect(
        resizeRect(
          rect,
          'se',
          {
            x: rect.x + rect.width + direction.x * step,
            y: rect.y + rect.height + direction.y * step,
          },
          image,
          aspect,
        ),
      );
      return;
    }
    const step = Math.max(1, longEdge * KEY_MOVE_FRACTION);
    setRect(moveRect(rect, direction.x * step, direction.y * step, image));
  };

  const onConfirm = async () => {
    const el = imageRef.current;
    if (!el || !image || !rect || !file) {
      return;
    }
    setEncoding(true);
    try {
      const blob = await encodeImageRegion(
        el,
        rect,
        fitOutputSize(rect, rect.width / rect.height, maxOutputSize),
        file.type,
      );
      if (blob) {
        onCrop(blob, {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    } finally {
      setEncoding(false);
    }
  };

  const percent = (value: number, total: number) => `${(value / total) * 100}%`;

  return (
    <Dialog.Root isOpen={isOpen} onClose={onCancel} className="max-w-2xl">
      <Dialog.Title>{labels.title}</Dialog.Title>
      {labels.description && (
        <Dialog.Description>{labels.description}</Dialog.Description>
      )}
      <div
        ref={setFrame}
        role="group"
        aria-label={labels.title}
        tabIndex={0}
        data-testid="image-crop-frame"
        data-shape={shape}
        className="border-border bg-background-secondary focus-visible:ring-primary relative mx-auto mt-4 cursor-crosshair touch-none overflow-hidden rounded-md border-(length:--border-width) outline-none select-none focus-visible:ring-2"
        style={{
          aspectRatio: imageRatio,
          width: `min(100%, ${FRAME_MAX_VIEWPORT_HEIGHT * imageRatio}vh)`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        onKeyDown={onKeyDown}
      >
        {url && (
          <img
            key={url}
            ref={imageRef}
            src={url}
            alt=""
            draggable={false}
            onLoad={onImageLoad}
            onError={onLoadError}
            className="pointer-events-none absolute top-0 left-0 h-full w-full max-w-none"
            style={image ? undefined : { visibility: 'hidden' }}
          />
        )}
        {image && rect && (
          <>
            <div
              data-crop-area=""
              data-testid="image-crop-area"
              className={`absolute cursor-move overflow-hidden border-2 border-white ${DIM}`}
              style={{
                left: percent(rect.x, image.width),
                top: percent(rect.y, image.height),
                width: percent(rect.width, image.width),
                height: percent(rect.height, image.height),
              }}
            >
              {shape === 'round' && (
                <div
                  aria-hidden
                  data-testid="image-crop-round-mask"
                  className={`pointer-events-none absolute inset-0 rounded-full ${DIM}`}
                />
              )}
            </div>
            {HANDLES.map((handle) => (
              <span
                key={handle.id}
                aria-hidden
                data-crop-handle={handle.id}
                className={`absolute flex size-6 items-center justify-center ${handle.cursor}`}
                style={{
                  transform: `translate(${-handle.x * 100}%, ${-handle.y * 100}%)`,
                  left: percent(rect.x + rect.width * handle.x, image.width),
                  top: percent(rect.y + rect.height * handle.y, image.height),
                }}
              >
                <span className="size-2.5 border border-black/60 bg-white" />
              </span>
            ))}
          </>
        )}
      </div>
      {labels.smallArea && rect && isSoftCrop(rect) && (
        <p
          role="status"
          data-testid="image-crop-warning"
          className="text-foreground-secondary mt-3 text-sm"
        >
          {labels.smallArea}
        </p>
      )}
      <Dialog.Actions>
        <div className="mr-auto flex items-center gap-1">
          {onRemove && labels.remove && (
            <Tooltip content={labels.remove} side="top">
              <Button
                variant="text"
                size="icon"
                aria-label={labels.remove}
                disabled={busy}
                onClick={onRemove}
                className="text-accent-red-strong"
              >
                <Trash2Icon size={18} aria-hidden />
              </Button>
            </Tooltip>
          )}
          {onReplace && labels.replace && (
            <Tooltip content={labels.replace} side="top">
              <Button
                variant="text"
                size="icon"
                aria-label={labels.replace}
                disabled={busy}
                onClick={onReplace}
              >
                <UploadIcon size={18} aria-hidden />
              </Button>
            </Tooltip>
          )}
          {labels.reset && (
            <Button variant="text" disabled={!image || busy} onClick={reset}>
              {labels.reset}
            </Button>
          )}
        </div>
        <Dialog.Close>{labels.cancel}</Dialog.Close>
        <Button disabled={!image || busy} onClick={() => void onConfirm()}>
          {labels.confirm}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
};
