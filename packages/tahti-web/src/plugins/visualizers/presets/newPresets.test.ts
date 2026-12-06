import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import type { VisualizerScheme } from '../types';
import { CUBE_GRID, cubeFieldPreset, detectBeat } from './cubeField';
import { ORBIT_RING_COUNT, orbitingRingsPreset } from './orbitingRings';
import {
  TUNNEL_RING_COUNT,
  TUNNEL_RING_SPACING,
  tunnelFlythroughPreset,
  tunnelRingZ,
} from './tunnelFlythrough';

const scheme: VisualizerScheme = {
  accent: '#22D3EE',
  highlight: '#A78BFA',
  bg: '#0B1220',
  text: '#F8FAFC',
  muted: '#64748B',
};

describe('tunnelFlythroughPreset', () => {
  it('adds one ring per configured ring', () => {
    const scene = new THREE.Scene();
    tunnelFlythroughPreset.build(scene, scheme);
    const group = scene.children[0] as THREE.Group;
    expect(group.children).toHaveLength(TUNNEL_RING_COUNT);
  });

  it('wraps rings back to the far end once they pass the camera', () => {
    const length = TUNNEL_RING_COUNT * TUNNEL_RING_SPACING;
    expect(tunnelRingZ(0, 0)).toBeCloseTo(tunnelRingZ(0, length));
    expect(tunnelRingZ(0, 1)).toBeGreaterThan(tunnelRingZ(0, 0));
  });

  it('moves rings further on a loud frame than on a quiet one', () => {
    const quietScene = new THREE.Scene();
    const loudScene = new THREE.Scene();
    const quiet = tunnelFlythroughPreset.build(quietScene, scheme);
    const loud = tunnelFlythroughPreset.build(loudScene, scheme);
    quiet.update(0.05, 0);
    loud.update(0.05, 1);
    const quietRing = (quietScene.children[0] as THREE.Group).children[0]!;
    const loudRing = (loudScene.children[0] as THREE.Group).children[0]!;
    expect(loudRing.position.z).toBeGreaterThan(quietRing.position.z);
  });
});

describe('orbitingRingsPreset', () => {
  it('builds a planet, its rings and moons, and scales rings with the level', () => {
    const scene = new THREE.Scene();
    const preset = orbitingRingsPreset.build(scene, scheme);
    const group = scene.children[0] as THREE.Group;
    const rings = group.children.filter(
      (child) =>
        child instanceof THREE.Mesh &&
        child.geometry instanceof THREE.RingGeometry,
    );
    expect(rings).toHaveLength(ORBIT_RING_COUNT);

    preset.update(1, 0);
    const quietScale = rings[0]!.scale.x;
    preset.update(1, 1);
    expect(rings[0]!.scale.x).toBeGreaterThan(quietScale);
  });
});

describe('cubeFieldPreset', () => {
  it('draws the grid as one instanced mesh', () => {
    const scene = new THREE.Scene();
    cubeFieldPreset.build(scene, scheme);
    const group = scene.children[0] as THREE.Group;
    const mesh = group.children.find(
      (child): child is THREE.InstancedMesh =>
        child instanceof THREE.InstancedMesh,
    );
    expect(mesh?.count).toBe(CUBE_GRID * CUBE_GRID);
  });

  it('detects a beat on a rising loud frame, then waits out the cooldown', () => {
    const state = { last: -1, lastLevel: 0 };
    expect(detectBeat(state, 0, 0.2)).toBe(false);
    expect(detectBeat(state, 0.05, 0.9)).toBe(true);
    state.lastLevel = 0.2;
    expect(detectBeat(state, 0.1, 0.9)).toBe(false);
    state.lastLevel = 0.2;
    expect(detectBeat(state, 0.5, 0.9)).toBe(true);
  });

  it('never fires on a steady loud level', () => {
    const state = { last: -1, lastLevel: 0.9 };
    expect(detectBeat(state, 1, 0.9)).toBe(false);
  });
});
