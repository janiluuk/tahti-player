export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Rect = Point & Size;

export type CropHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export type CropGesture =
  | { kind: 'move'; grab: Point; start: Rect }
  | { kind: 'resize'; handle: CropHandle; start: Rect }
  | { kind: 'draw'; anchor: Point };

export const MIN_EDGE = 32;
export const DEFAULT_COVERAGE = 0.65;
export const SOFT_EDGE = 400;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const clampPoint = (point: Point, image: Size): Point => ({
  x: clamp(point.x, 0, image.width),
  y: clamp(point.y, 0, image.height),
});

export const largestCrop = (image: Size, aspect: number | null): Size => {
  if (aspect === null) {
    return { width: image.width, height: image.height };
  }
  const width = Math.min(image.width, image.height * aspect);
  return { width, height: width / aspect };
};

export const minCropSize = (image: Size, aspect: number | null): Size => {
  const largest = largestCrop(image, aspect);
  const edge = Math.min(MIN_EDGE, image.width, image.height);
  if (aspect === null) {
    return { width: edge, height: edge };
  }
  const width = Math.min(Math.max(edge, edge * aspect), largest.width);
  return { width, height: width / aspect };
};

export const defaultCrop = (
  image: Size,
  aspect: number | null,
  coverage = DEFAULT_COVERAGE,
): Rect => {
  const largest = largestCrop(image, aspect);
  const width = largest.width * coverage;
  const height = largest.height * coverage;
  return {
    x: (image.width - width) / 2,
    y: (image.height - height) / 2,
    width,
    height,
  };
};

export const clampRect = (rect: Rect, image: Size): Rect => {
  const width = Math.min(rect.width, image.width);
  const height = Math.min(rect.height, image.height);
  return {
    x: clamp(rect.x, 0, image.width - width),
    y: clamp(rect.y, 0, image.height - height),
    width,
    height,
  };
};

export const moveRect = (
  rect: Rect,
  dx: number,
  dy: number,
  image: Size,
): Rect => clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, image);

/** Scales the crop about its centre. A factor below 1 zooms in. */
export const zoomRect = (
  rect: Rect,
  factor: number,
  image: Size,
  aspect: number | null,
): Rect => {
  const largest = largestCrop(image, aspect);
  const min = minCropSize(image, aspect);
  const lower = Math.max(min.width / rect.width, min.height / rect.height);
  const upper = Math.min(
    largest.width / rect.width,
    largest.height / rect.height,
  );
  const scale = clamp(factor, Math.min(lower, upper), upper);
  const width = rect.width * scale;
  const height = rect.height * scale;
  return clampRect(
    {
      x: rect.x + rect.width / 2 - width / 2,
      y: rect.y + rect.height / 2 - height / 2,
      width,
      height,
    },
    image,
  );
};

const resizeFromCorner = (
  rect: Rect,
  handle: CropHandle,
  point: Point,
  image: Size,
  aspect: number | null,
): Rect => {
  const min = minCropSize(image, aspect);
  const east = handle.includes('e');
  const south = handle.includes('s');
  const ax = east ? rect.x : rect.x + rect.width;
  const ay = south ? rect.y : rect.y + rect.height;
  const dx = Math.max(0, east ? point.x - ax : ax - point.x);
  const dy = Math.max(0, south ? point.y - ay : ay - point.y);
  const availW = east ? image.width - ax : ax;
  const availH = south ? image.height - ay : ay;
  let width: number;
  let height: number;
  if (aspect === null) {
    width = clamp(dx, min.width, availW);
    height = clamp(dy, min.height, availH);
  } else {
    width = clamp(
      (dx + dy * aspect) / 2,
      min.width,
      Math.min(availW, availH * aspect),
    );
    height = width / aspect;
  }
  return {
    x: east ? ax : ax - width,
    y: south ? ay : ay - height,
    width,
    height,
  };
};

const resizeFromEdge = (
  rect: Rect,
  handle: CropHandle,
  point: Point,
  image: Size,
  aspect: number | null,
): Rect => {
  const min = minCropSize(image, aspect);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  if (handle === 'e' || handle === 'w') {
    const east = handle === 'e';
    const ax = east ? rect.x : rect.x + rect.width;
    const dx = Math.max(0, east ? point.x - ax : ax - point.x);
    const availW = east ? image.width - ax : ax;
    const maxHeight = 2 * Math.min(cy, image.height - cy);
    const width = clamp(
      dx,
      min.width,
      aspect === null ? availW : Math.min(availW, maxHeight * aspect),
    );
    const height = aspect === null ? rect.height : width / aspect;
    return {
      x: east ? ax : ax - width,
      y: aspect === null ? rect.y : cy - height / 2,
      width,
      height,
    };
  }
  const south = handle === 's';
  const ay = south ? rect.y : rect.y + rect.height;
  const dy = Math.max(0, south ? point.y - ay : ay - point.y);
  const availH = south ? image.height - ay : ay;
  const maxWidth = 2 * Math.min(cx, image.width - cx);
  const height = clamp(
    dy,
    min.height,
    aspect === null ? availH : Math.min(availH, maxWidth / aspect),
  );
  const width = aspect === null ? rect.width : height * aspect;
  return {
    x: aspect === null ? rect.x : cx - width / 2,
    y: south ? ay : ay - height,
    width,
    height,
  };
};

/**
 * Drags `handle` to `point` (image pixels). The opposite corner, or the
 * opposite edge, stays put; with a locked aspect the other side follows.
 */
export const resizeRect = (
  rect: Rect,
  handle: CropHandle,
  point: Point,
  image: Size,
  aspect: number | null,
): Rect => {
  const p = clampPoint(point, image);
  return handle.length === 2
    ? resizeFromCorner(rect, handle, p, image, aspect)
    : resizeFromEdge(rect, handle, p, image, aspect);
};

/** A new rectangle drawn from `anchor` to `point`, kept inside the image. */
export const drawRect = (
  anchor: Point,
  point: Point,
  image: Size,
  aspect: number | null,
): Rect => {
  const a = clampPoint(anchor, image);
  const p = clampPoint(point, image);
  const right = p.x >= a.x;
  const down = p.y >= a.y;
  const dx = Math.abs(p.x - a.x);
  const dy = Math.abs(p.y - a.y);
  const availW = right ? image.width - a.x : a.x;
  const availH = down ? image.height - a.y : a.y;
  const min = minCropSize(image, aspect);
  let width: number;
  let height: number;
  if (aspect === null) {
    width = clamp(dx, Math.min(min.width, availW), availW);
    height = clamp(dy, Math.min(min.height, availH), availH);
  } else {
    const upper = Math.min(availW, availH * aspect);
    width = clamp(Math.max(dx, dy * aspect), Math.min(min.width, upper), upper);
    height = width / aspect;
  }
  return {
    x: right ? a.x : a.x - width,
    y: down ? a.y : a.y - height,
    width,
    height,
  };
};

export const applyGesture = (
  gesture: CropGesture,
  point: Point,
  image: Size,
  aspect: number | null,
): Rect => {
  switch (gesture.kind) {
    case 'move':
      return moveRect(
        gesture.start,
        point.x - gesture.grab.x,
        point.y - gesture.grab.y,
        image,
      );
    case 'resize':
      return resizeRect(gesture.start, gesture.handle, point, image, aspect);
    case 'draw':
      return drawRect(gesture.anchor, point, image, aspect);
  }
};

/** True when the picked area is small enough that any slot will show it
 * soft. */
export const isSoftCrop = (rect: Rect): boolean =>
  Math.max(rect.width, rect.height) < SOFT_EDGE;

/**
 * Output size for a crop of `crop` image pixels: the crop's own size, scaled
 * down so its longest edge is at most `maxEdge`, never scaled up.
 */
export const fitOutputSize = (
  crop: Size,
  aspect: number,
  maxEdge: number,
): Size => {
  const width = Math.max(
    1,
    Math.round(Math.min(crop.width, maxEdge, maxEdge * aspect)),
  );
  return { width, height: Math.max(1, Math.round(width / aspect)) };
};

/** Scales `image` down to fit inside `bounds`, keeping its aspect. */
export const fitWithin = (image: Size, bounds: Size): Size => {
  const ratio = Math.min(
    1,
    bounds.width / image.width,
    bounds.height / image.height,
  );
  return {
    width: Math.max(1, Math.round(image.width * ratio)),
    height: Math.max(1, Math.round(image.height * ratio)),
  };
};
