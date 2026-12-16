import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { loadSettingsNamespace } from '@tahti-player/i18n';

import type { TahtiPlayable } from '../../api/types';
import { usePlayerStore } from '../../stores/playerStore';
import { runTrayAction, trayState } from './desktop';

const ONE: TahtiPlayable = {
  id: 'sound:one',
  kind: 'sound',
  title: 'Night Drive',
  artist: 'Aino',
  streamUrl: 'https://cdn.example/one.mp3',
  protocol: 'https',
};
const TWO: TahtiPlayable = { ...ONE, id: 'sound:two', title: 'Day Ride' };

describe('desktop tray', () => {
  beforeEach(async () => {
    await loadSettingsNamespace();
    usePlayerStore.getState().clearQueue();
  });

  afterEach(() => {
    usePlayerStore.getState().clearQueue();
  });

  it('greys out the playback items with nothing queued', () => {
    expect(trayState()).toEqual({
      playing: false,
      hasTrack: false,
      tooltip: null,
      labels: {
        show: 'Show Tahti',
        play: 'Play',
        pause: 'Pause',
        previous: 'Previous',
        next: 'Next',
        quit: 'Quit Tahti',
      },
    });
  });

  it('names the playing track and toggles, skips and goes back', () => {
    usePlayerStore.getState().playFromList([ONE, TWO], 0);
    usePlayerStore.setState({ status: 'playing' });
    expect(trayState()).toMatchObject({
      playing: true,
      hasTrack: true,
      tooltip: 'Aino – Night Drive',
    });

    runTrayAction('toggle');
    expect(usePlayerStore.getState().status).toBe('paused');
    runTrayAction('toggle');
    expect(usePlayerStore.getState().status).toBe('playing');

    runTrayAction('next');
    expect(usePlayerStore.getState().currentId).toBe('sound:two');
    runTrayAction('previous');
    expect(usePlayerStore.getState().currentId).toBe('sound:one');
  });
});
