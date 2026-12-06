import * as THREE from 'three';

import type { PresetScene, VisualizerPreset } from '../types';

export const CUBE_GRID = 14;
const SPACING = 0.62;
const BEAT_THRESHOLD = 0.55;
const BEAT_COOLDOWN = 0.18;

export type BeatState = { last: number; lastLevel: number };

export function detectBeat(
  state: BeatState,
  elapsed: number,
  level: number,
): boolean {
  const rising = level - state.lastLevel > 0.08;
  state.lastLevel = level;
  if (level < BEAT_THRESHOLD || !rising) {
    return false;
  }
  if (elapsed - state.last < BEAT_COOLDOWN) {
    return false;
  }
  state.last = elapsed;
  return true;
}

export const cubeFieldPreset: VisualizerPreset = {
  id: 'CUBE_FIELD',
  description: 'A field of cubes that jump on every beat.',
  build(scene, scheme): PresetScene {
    const count = CUBE_GRID * CUBE_GRID;
    const material = new THREE.MeshStandardMaterial({
      roughness: 0.4,
      metalness: 0.1,
    });
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.44, 0.44, 0.44),
      material,
      count,
    );
    const accent = new THREE.Color(scheme.accent);
    const highlight = new THREE.Color(scheme.highlight);
    const tint = new THREE.Color();
    const heights = new Float32Array(count);
    const distances = new Float32Array(count);
    const half = (CUBE_GRID - 1) / 2;

    for (let index = 0; index < count; index += 1) {
      const x = (index % CUBE_GRID) - half;
      const z = Math.floor(index / CUBE_GRID) - half;
      distances[index] = Math.hypot(x, z);
      mesh.setColorAt(
        index,
        tint.copy(accent).lerp(highlight, distances[index]! / (half * 1.42)),
      );
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    const group = new THREE.Group();
    group.add(mesh);
    const light = new THREE.DirectionalLight(0xffffff, 2.2);
    light.position.set(2, 5, 3);
    group.add(light, new THREE.AmbientLight(0xffffff, 0.45));
    group.rotation.x = 0.5;
    group.position.set(0, -1, -0.5);
    scene.add(group);

    const dummy = new THREE.Object3D();
    const beat: BeatState = { last: -1, lastLevel: 0 };
    let waveStart = -10;

    return {
      update: (elapsed, level) => {
        if (detectBeat(beat, elapsed, level)) {
          waveStart = elapsed;
        }
        const wavefront = (elapsed - waveStart) * 9;
        for (let index = 0; index < count; index += 1) {
          const distance = distances[index] ?? 0;
          const hit = Math.max(0, 1 - Math.abs(distance - wavefront) / 1.2);
          const idle = (Math.sin(elapsed * 1.3 + distance * 0.6) + 1) * 0.08;
          const target = idle + hit * (0.6 + level * 1.2);
          heights[index] =
            (heights[index] ?? 0) + (target - (heights[index] ?? 0)) * 0.25;
          dummy.position.set(
            ((index % CUBE_GRID) - half) * SPACING,
            heights[index] ?? 0,
            (Math.floor(index / CUBE_GRID) - half) * SPACING,
          );
          dummy.scale.set(1, 1 + (heights[index] ?? 0) * 1.2, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        group.rotation.y = elapsed * 0.08;
      },
    };
  },
};
