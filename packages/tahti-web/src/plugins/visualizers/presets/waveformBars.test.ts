import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import type { VisualizerScheme } from '../types';
import { waveformBarsPreset } from './waveformBars';

const scheme: VisualizerScheme = {
  accent: '#22D3EE',
  highlight: '#A78BFA',
  bg: '#0B1220',
  text: '#F8FAFC',
  muted: '#64748B',
};

describe('waveformBarsPreset (water mirror)', () => {
  it('adds a rippling water plane to the scene', () => {
    const scene = new THREE.Scene();
    waveformBarsPreset.build(scene, scheme);

    expect(waveformBarsPreset.id).toBe('WAVEFORM_BARS');
    expect(scene.children).toHaveLength(1);
    expect(scene.children[0]).toBeInstanceOf(THREE.Mesh);
  });

  it('update() displaces the surface with the audio level without throwing', () => {
    const scene = new THREE.Scene();
    const preset = waveformBarsPreset.build(scene, scheme);
    const mesh = scene.children[0] as THREE.Mesh;
    const position = (mesh.geometry as THREE.PlaneGeometry).getAttribute(
      'position',
    ) as THREE.BufferAttribute;
    const before = position.getZ(0);

    expect(() => preset.update(1.5, 0.8)).not.toThrow();
    expect(position.getZ(0)).not.toBe(before);
  });
});
