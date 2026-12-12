import type { Rgb } from './artworkVisualizerScheme';

export type ArtworkPalette = {
  /** Mean colour of the whole cover. */
  average: Rgb;
  /** Up to `count` colours, the largest area first. */
  colors: Rgb[];
};

type Box = Rgb[];

const MIN_ALPHA = 128;
const REFINE_PASSES = 4;

function channelRange(box: Box, channel: 0 | 1 | 2): number {
  let min = 255;
  let max = 0;
  for (const pixel of box) {
    min = Math.min(min, pixel[channel]);
    max = Math.max(max, pixel[channel]);
  }
  return max - min;
}

function widestChannel(box: Box): 0 | 1 | 2 {
  const ranges = [
    channelRange(box, 0),
    channelRange(box, 1),
    channelRange(box, 2),
  ];
  const widest = ranges.indexOf(Math.max(...ranges));
  return widest === 1 ? 1 : widest === 2 ? 2 : 0;
}

function mean(box: Box): Rgb {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const [red, green, blue] of box) {
    r += red;
    g += green;
    b += blue;
  }
  const n = Math.max(1, box.length);
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

function distance(a: Rgb, b: Rgb): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Splits the cover's pixels into boxes by median cut (always halving the
 * box with the widest colour spread, weighted by its size) and returns
 * colours refined with a few k-means passes, the largest area first,
 * merging near-identical colours.
 * `data` is RGBA as `getImageData` returns it; see-through pixels are
 * skipped. Null for an empty or fully transparent image. */
export function extractArtworkPalette(
  data: ArrayLike<number>,
  count = 5,
): ArtworkPalette | null {
  const pixels: Box = [];
  for (let i = 0; i + 3 < data.length; i += 4) {
    if ((data[i + 3] ?? 255) >= MIN_ALPHA) {
      pixels.push([data[i]!, data[i + 1]!, data[i + 2]!]);
    }
  }
  if (pixels.length === 0) {
    return null;
  }
  const boxes: Box[] = [pixels];
  while (boxes.length < count * 2) {
    let pick = -1;
    let score = 0;
    boxes.forEach((box, index) => {
      if (box.length < 2) {
        return;
      }
      const spread =
        channelRange(box, widestChannel(box)) * Math.sqrt(box.length);
      if (spread > score) {
        score = spread;
        pick = index;
      }
    });
    if (pick < 0) {
      break;
    }
    const box = boxes[pick]!;
    const channel = widestChannel(box);
    const sorted = [...box].sort((a, b) => a[channel] - b[channel]);
    const half = Math.floor(sorted.length / 2);
    boxes.splice(pick, 1, sorted.slice(0, half), sorted.slice(half));
  }
  let centres = boxes.filter((box) => box.length > 0).map(mean);
  let groups: Box[] = [];
  for (let pass = 0; pass < REFINE_PASSES; pass += 1) {
    groups = centres.map(() => []);
    for (const pixel of pixels) {
      let nearest = 0;
      let best = Infinity;
      centres.forEach((centre, index) => {
        const d = distance(centre, pixel);
        if (d < best) {
          best = d;
          nearest = index;
        }
      });
      groups[nearest]!.push(pixel);
    }
    groups = groups.filter((group) => group.length > 0);
    centres = groups.map(mean);
  }
  const ranked = groups
    .map((group, index) => ({ color: centres[index]!, size: group.length }))
    .sort((a, b) => b.size - a.size);
  const colors: Rgb[] = [];
  for (const { color } of ranked) {
    if (colors.every((kept) => distance(kept, color) > 24)) {
      colors.push(color);
    }
    if (colors.length === count) {
      break;
    }
  }
  return { average: mean(pixels), colors };
}
