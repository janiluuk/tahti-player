import { afterEach, describe, expect, it } from 'vitest';

import {
  hasExternalAnalyser,
  isExternalPlaybackActive,
  preferInternalEngine,
  setExternalPlaybackActive,
} from '@tahti-player/audio-core';

import { usePlayerStore } from '../stores/playerStore';
import { ensureAudioCoreBridge } from './audioCoreBridge';

describe('audioCoreBridge', () => {
  afterEach(() => {
    usePlayerStore.setState({ analyser: null, status: 'idle' });
    setExternalPlaybackActive(false);
    preferInternalEngine();
  });

  it('syncs analyser and playback status from playerStore to audio-core', () => {
    ensureAudioCoreBridge();
    const fakeAnalyser = {
      context: { sampleRate: 48000 },
      fftSize: 256,
    } as unknown as AnalyserNode;

    usePlayerStore.setState({ status: 'playing', analyser: null });
    expect(isExternalPlaybackActive()).toBe(true);
    expect(hasExternalAnalyser()).toBe(false);

    usePlayerStore.setState({ analyser: fakeAnalyser });
    expect(hasExternalAnalyser()).toBe(true);

    usePlayerStore.setState({ status: 'paused', analyser: null });
    expect(isExternalPlaybackActive()).toBe(false);
    expect(hasExternalAnalyser()).toBe(false);
  });
});
