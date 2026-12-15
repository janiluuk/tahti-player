import { useMemo } from 'react';

import { readAudioLevel } from '../lib/audioLevel';
import { usePlayerStore } from '../stores/playerStore';

/** Live loudness for the waveform of the playing track, or null when this
 * track is not the one playing or no analyser is attached (cross-origin
 * streams). */
export function useWaveformLevel(isCurrent: boolean): (() => number) | null {
  const analyser = usePlayerStore((s) => s.analyser);
  const playing = usePlayerStore((s) => s.status === 'playing');
  const active = isCurrent && playing && analyser != null;
  return useMemo(() => {
    if (!active || !analyser) {
      return null;
    }
    let data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    return () => {
      if (data.length !== analyser.frequencyBinCount) {
        data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }
      return readAudioLevel(analyser, data);
    };
  }, [active, analyser]);
}
