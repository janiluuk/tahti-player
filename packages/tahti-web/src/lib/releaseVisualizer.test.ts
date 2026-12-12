import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  readReleaseVisualizerPreference,
  releaseVisualizerPresets,
  resolveNewReleaseVisualizer,
  saveReleaseVisualizerPreference,
} from './releaseVisualizer';

describe('releaseVisualizer', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('excludes MINIMAL from selectable presets', () => {
    const presets = releaseVisualizerPresets();
    expect(presets.length).toBeGreaterThan(0);
    expect(presets).not.toContain('MINIMAL');
  });

  it('returns default preference when storage is empty or malformed', () => {
    expect(readReleaseVisualizerPreference()).toEqual({
      mode: 'specific',
      preset: 'WATER_RIPPLE',
    });

    localStorage.setItem('tahti-release-visualizer-default', '{bad');
    expect(readReleaseVisualizerPreference()).toEqual({
      mode: 'specific',
      preset: 'WATER_RIPPLE',
    });

    localStorage.setItem(
      'tahti-release-visualizer-default',
      JSON.stringify({ mode: 'invalid', preset: 'MINIMAL' }),
    );
    expect(readReleaseVisualizerPreference()).toEqual({
      mode: 'specific',
      preset: 'WATER_RIPPLE',
    });
  });

  it('saves and resolves specific, off, and random modes', () => {
    const presets = releaseVisualizerPresets();
    const chosen = presets[0]!;

    saveReleaseVisualizerPreference({ mode: 'specific', preset: chosen });
    expect(readReleaseVisualizerPreference()).toEqual({
      mode: 'specific',
      preset: chosen,
    });
    expect(resolveNewReleaseVisualizer()).toBe(chosen);

    saveReleaseVisualizerPreference({ mode: 'off', preset: chosen });
    expect(resolveNewReleaseVisualizer()).toBe('MINIMAL');

    saveReleaseVisualizerPreference({ mode: 'random', preset: chosen });
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    expect(resolveNewReleaseVisualizer()).toBe(presets[presets.length - 1]);
  });
});
