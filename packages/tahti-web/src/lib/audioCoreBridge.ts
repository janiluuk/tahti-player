import {
  clearExternalAnalyser,
  setExternalAnalyser,
  setExternalPlaybackActive,
} from '@tahti-player/audio-core';

import { usePlayerStore } from '../stores/playerStore';

let subscribed = false;

export function ensureAudioCoreBridge(): void {
  if (subscribed || typeof window === 'undefined') {
    return;
  }
  subscribed = true;
  const syncAnalyser = (analyser: AnalyserNode | null) => {
    if (analyser) {
      setExternalAnalyser(analyser, analyser.context as AudioContext);
    } else {
      clearExternalAnalyser();
    }
  };
  const syncStatus = (status: string) => {
    setExternalPlaybackActive(status === 'playing' || status === 'loading');
  };
  const initial = usePlayerStore.getState();
  syncAnalyser(initial.analyser);
  syncStatus(initial.status);
  usePlayerStore.subscribe((state, prev) => {
    if (state.analyser !== prev.analyser) {
      syncAnalyser(state.analyser);
    }
    if (state.status !== prev.status) {
      syncStatus(state.status);
    }
  });
}
