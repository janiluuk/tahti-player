import type { StudioSound } from '../../../api/studio-types';

/** A track counts as processing until its row waveform exists: the API marks
 * audio READY first, and a sound with `peaks: null` is still waiting for the
 * waveform job. An empty array means "tried, no waveform" and counts as done;
 * embeds never get one. */
export function isProcessingSound(
  sound: Pick<StudioSound, 'status' | 'embedProvider' | 'peaks'>,
): boolean {
  if (sound.embedProvider) {
    return false;
  }
  if (sound.status === 'PENDING' || sound.status === 'PROCESSING') {
    return true;
  }
  return sound.status === 'READY' && sound.peaks === null;
}
