import { describe, expect, it } from 'vitest';

import {
  CALM_RADIO_MODES,
  radioVisualizerPreset,
  radioVisualizerRotation,
} from './radioVisualizer';

describe('radio visualizer defaults', () => {
  it('keeps a saved advanced mode', () => {
    expect(radioVisualizerPreset('station', 'QUANTUM')).toBe('quantum');
  });
  it('chooses a stable mix of advanced modes across channels', () => {
    const keys = [
      'tahti-radio',
      'dj-moonlight',
      'northern-lights',
      'midnight-cartography',
    ];
    const modes = keys.map((key) => radioVisualizerPreset(key, 'AURORA'));
    expect(new Set(modes).size).toBeGreaterThan(1);
    expect(keys.map((key) => radioVisualizerPreset(key))).toEqual(modes);
  });
});

describe('radioVisualizerRotation', () => {
  it('only uses calm modes and is stable for a track', () => {
    const tracks = Array.from({ length: 40 }, (_, index) => `track-${index}`);
    const modes = tracks.map((track) =>
      radioVisualizerRotation('tahti-radio', track),
    );
    expect(modes.every((mode) => CALM_RADIO_MODES.includes(mode))).toBe(true);
    expect(new Set(modes).size).toBeGreaterThan(1);
    expect(radioVisualizerRotation('tahti-radio', 'track-3')).toBe(modes[3]);
  });
});
