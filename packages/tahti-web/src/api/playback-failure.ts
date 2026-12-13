import { sendJson } from './http';
import { isForceMock } from './mode';

const reported = new Set<string>();

/** Tells the API a track would not load. The API checks the file itself and
 * takes the track out of play only when it is really missing. Once per track
 * per session; failures to report are ignored. */
export function reportUnplayableSound(soundId: string): void {
  if (isForceMock() || reported.has(soundId)) {
    return;
  }
  reported.add(soundId);
  void sendJson(
    `/api/tracks/${encodeURIComponent(soundId)}/playback-failed`,
    'POST',
  ).catch(() => undefined);
}
