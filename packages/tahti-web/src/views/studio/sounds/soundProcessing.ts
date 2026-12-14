import type { StudioSound } from '../../../api/studio-types';

/** The copyright check matched someone else's recording: not released. */
export function isRightsHeld(sound: Pick<StudioSound, 'rightsState'>): boolean {
  return sound.rightsState === 'HELD';
}

/** A track counts as processing until its row waveform exists: the API marks
 * audio READY first, and a sound with `peaks: null` is still waiting for the
 * waveform job. An empty array means "tried, no waveform" and counts as done;
 * embeds never get one. */
export function isProcessingSound(
  sound: Pick<
    StudioSound,
    'status' | 'embedProvider' | 'peaks' | 'rightsState'
  >,
): boolean {
  if (sound.embedProvider || isRightsHeld(sound)) {
    return false;
  }
  if (sound.status === 'PENDING' || sound.status === 'PROCESSING') {
    return true;
  }
  return sound.status === 'READY' && sound.peaks === null;
}
