import type { TahtiPlayable } from '../api/types';

/** The station's own name for a radio playable. Curated presets and the
 * listener's own stations carry the current song as the title and the
 * station as the artist; every other station keeps its name as the title. */
export function radioStationName(playable: TahtiPlayable): string | null {
  const usesArtist =
    playable.id.startsWith('radio-preset:') ||
    playable.id.startsWith('radio:my-');
  const name = (usesArtist ? playable.artist : playable.title)?.trim();
  return name || null;
}
