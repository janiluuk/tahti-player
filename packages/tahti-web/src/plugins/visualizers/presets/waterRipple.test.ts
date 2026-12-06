import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import type { VisualizerScheme } from '../types';
import {
  waterGlassPreset,
  waterMirrorPreset,
  waterRipplePreset,
} from './waterRipple';

const scheme: VisualizerScheme = {
  accent: '#22D3EE',
  highlight: '#A78BFA',
  bg: '#0B1220',
  text: '#F8FAFC',
  muted: '#64748B',
};

describe('water ripple variants', () => {
  it.each([
    [waterRipplePreset, 'WATER_RIPPLE'],
    [waterMirrorPreset, 'WAVEFORM_BARS'],
    [waterGlassPreset, 'PARTICLE_FIELD'],
  ] as const)('%s keeps its stored id and builds a plane', (preset, id) => {
    const scene = new THREE.Scene();
    expect(preset.id).toBe(id);
    const built = preset.build(scene, scheme);
    expect(scene.children[0]).toBeInstanceOf(THREE.Mesh);
    expect(() => built.update(0.5, 0.4)).not.toThrow();
  });
});
