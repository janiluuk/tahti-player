/** Generated cover art for tracks/artists/channels that haven't uploaded
 * their own — one of a fixed set of abstract gradient "blob" covers, picked
 * deterministically by hashing an id so the same item always gets the same
 * placeholder rather than a different one on every render. */

const PALETTES: Array<{ from: string; mid?: string; to: string }> = [
  { from: '#22D3EE', to: '#A78BFA' },
  { from: '#FB7185', to: '#FBBF24' },
  { from: '#34D399', to: '#64748B' },
  { from: '#60A5FA', to: '#FBBF24' },
  { from: '#A78BFA', to: '#22D3EE' },
  { from: '#FBBF24', to: '#FB7185' },
  { from: '#34D399', to: '#A78BFA' },
  { from: '#A78BFA', to: '#FB7185' },
  { from: '#22D3EE', to: '#34D399' },
  { from: '#FB7185', to: '#A78BFA' },
  { from: '#0F172A', mid: '#F59E0B', to: '#F8FAFC' },
  { from: '#14532D', to: '#BBF7D0' },
  { from: '#7C2D12', to: '#FED7AA' },
  { from: '#1E3A8A', mid: '#67E8F9', to: '#0F172A' },
  { from: '#4C1D95', to: '#F472B6' },
  { from: '#111827', to: '#E5E7EB' },
  { from: '#831843', to: '#FCE7F3' },
  { from: '#064E3B', mid: '#FDE68A', to: '#022C22' },
];

const PLACEHOLDER_ARTWORK_COUNT = PALETTES.length;

type ShapeMode = 'blobs' | 'bands' | 'grid' | 'arcs';

function shapeModeFor(index: number): ShapeMode {
  return (['blobs', 'bands', 'grid', 'arcs'] as const)[index % 4]!;
}

function blobsForIndex(
  index: number,
): Array<{ cx: number; cy: number; r: number }> {
  const count = 3 + (index % 3);
  return Array.from({ length: count }, (_, b) => {
    const angle = ((b * 137.508 + index * 41) * Math.PI) / 180;
    const dist = 18 + ((index * 11 + b * 17) % 26);
    return {
      cx: 50 + Math.cos(angle) * dist,
      cy: 50 + Math.sin(angle) * dist,
      r: 16 + ((index * 7 + b * 13) % 22),
    };
  });
}

function shapesForIndex(index: number): string {
  const mode = shapeModeFor(index);
  if (mode === 'bands') {
    return [0, 1, 2, 3]
      .map((b) => {
        const y = 12 + b * 22 + ((index * 3 + b) % 7);
        const h = 10 + ((index + b * 5) % 12);
        return `<rect x="0" y="${y}" width="100" height="${h}" fill="#fff" opacity="${(0.08 + (b % 3) * 0.04).toFixed(2)}" />`;
      })
      .join('');
  }
  if (mode === 'grid') {
    const step = 18 + (index % 4) * 2;
    let out = '';
    for (let x = 8; x < 100; x += step) {
      for (let y = 8; y < 100; y += step) {
        const s = 6 + ((x + y + index) % 8);
        out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#fff" opacity="0.1" />`;
      }
    }
    return out;
  }
  if (mode === 'arcs') {
    return [0, 1, 2]
      .map((a) => {
        const r = 22 + a * 14 + (index % 5);
        return `<circle cx="50" cy="110" r="${r}" fill="none" stroke="#fff" stroke-width="4" opacity="${(0.12 + a * 0.05).toFixed(2)}" />`;
      })
      .join('');
  }
  return blobsForIndex(index)
    .map(
      (b, j) =>
        `<circle cx="${b.cx.toFixed(1)}" cy="${b.cy.toFixed(1)}" r="${b.r.toFixed(1)}" fill="#fff" opacity="${(0.07 + (j % 3) * 0.05).toFixed(2)}" />`,
    )
    .join('');
}

function svgForIndex(index: number): string {
  const { from, mid, to } = PALETTES[index % PALETTES.length]!;
  const midStop = mid ? `<stop offset="50%" stop-color="${mid}"/>` : '';
  const shapes = shapesForIndex(index);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">` +
    `<stop offset="0%" stop-color="${from}"/>${midStop}` +
    `<stop offset="100%" stop-color="${to}"/>` +
    `</linearGradient></defs>` +
    `<rect width="100" height="100" fill="url(#g)"/>${shapes}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const cache = new Map<number, string>();

function seedToIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  }
  return hash % PLACEHOLDER_ARTWORK_COUNT;
}

/** Deterministic placeholder cover URL for an item with no real artwork —
 * pass a stable id (track id, channel slug, username) as `seed`. */
export function placeholderArtworkUrl(seed: string): string {
  return cachedSvg(seedToIndex(seed));
}

export function isPlaceholderArtworkUrl(url: string): boolean {
  if (!url.startsWith('data:image/svg+xml,')) {
    return false;
  }
  for (let index = 0; index < PLACEHOLDER_ARTWORK_COUNT; index++) {
    if (cachedSvg(index) === url) {
      return true;
    }
  }
  return false;
}

function cachedSvg(index: number): string {
  let svg = cache.get(index);
  if (!svg) {
    svg = svgForIndex(index);
    cache.set(index, svg);
  }
  return svg;
}

/** The bundled artwork presets (`public/artwork-presets/`), the same covers
 * the API assigns as defaults. */
export const DEFAULT_ARTWORK_COUNT = 16;

/** Deterministic default cover for an item without artwork: one of the
 * bundled presets, picked by hashing a stable id. */
export function defaultArtworkUrl(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100_003;
  }
  const preset = (hash % DEFAULT_ARTWORK_COUNT) + 1;
  return `/artwork-presets/artwork-${String(preset).padStart(2, '0')}.webp`;
}
