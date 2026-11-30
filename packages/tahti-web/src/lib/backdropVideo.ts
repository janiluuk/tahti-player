import { MEDIA_ORIGIN } from './imageRenditions';

/** Heights the tahti-org worker transcodes every uploaded background video
 * to (`<url>.h720.mp4`, `<url>.h1080.mp4`, H.264 without audio, max 30 fps)
 * plus a still at `<url>.poster.jpg`. Copies sit next to the original, so
 * they are derived from its URL; a missing copy falls through to the next
 * `<source>`. */
export const BACKDROP_VIDEO_HEIGHTS = [720, 1080] as const;
export type BackdropVideoHeight = (typeof BACKDROP_VIDEO_HEIGHTS)[number];

const VIDEO_PATH = /\.(mp4|webm|mov|m4v)$/i;
const RENDITION_PATH = /\.(h\d+\.mp4|poster\.jpg)$/i;

function transcodedBase(
  url: string | null | undefined,
  mediaOrigin: string,
): string | null {
  if (!url) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.origin !== mediaOrigin || parsed.search) {
    return null;
  }
  if (!VIDEO_PATH.test(parsed.pathname)) {
    return null;
  }
  if (RENDITION_PATH.test(parsed.pathname)) {
    return null;
  }
  return `${parsed.origin}${parsed.pathname}`;
}

export type BackdropVideoSource = { src: string; type?: string };

/** Sources in the order the browser should try them: the copy that fits the
 * screen, the smaller copy, then the uploaded file. */
export function backdropVideoSources(
  url: string | null | undefined,
  options: { preferHeight?: BackdropVideoHeight; mediaOrigin?: string } = {},
): BackdropVideoSource[] {
  if (!url) {
    return [];
  }
  const base = transcodedBase(url, options.mediaOrigin ?? MEDIA_ORIGIN);
  if (!base) {
    return [{ src: url }];
  }
  const heights: BackdropVideoHeight[] =
    options.preferHeight === 1080 ? [1080, 720] : [720];
  return [
    ...heights.map((height) => ({
      src: `${base}.h${height}.mp4`,
      type: 'video/mp4',
    })),
    { src: url },
  ];
}

export function backdropVideoPoster(
  url: string | null | undefined,
  mediaOrigin: string = MEDIA_ORIGIN,
): string | undefined {
  const base = transcodedBase(url, mediaOrigin);
  return base ? `${base}.poster.jpg` : undefined;
}

type ConnectionInfo = { saveData?: boolean; effectiveType?: string };

/** 1080p only for screens wide enough to show it and connections that are
 * neither metered-saving nor slow. */
export function preferredBackdropVideoHeight(
  screenWidthCssPx: number,
  devicePixelRatio: number,
  connection?: ConnectionInfo,
): BackdropVideoHeight {
  if (connection?.saveData) {
    return 720;
  }
  if (connection?.effectiveType && connection.effectiveType !== '4g') {
    return 720;
  }
  return screenWidthCssPx * Math.min(devicePixelRatio, 2) > 1600 ? 1080 : 720;
}
