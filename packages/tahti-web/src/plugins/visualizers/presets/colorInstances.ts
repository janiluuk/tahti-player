import * as THREE from 'three';

import { paletteGradient, TAU } from '../shared';
import type { PresetScene, VisualizerPreset } from '../types';

const INSTANCE_COUNT = 500;

/** Instanced particles drifting along orbital paths, in the spirit of the
 * WebGPU "instance path" demo (built on the classic WebGLRenderer this app
 * already runs, not true WebGPU). Per-instance color tone is a gradient
 * through the scheme's palette (the cover's colours when following the
 * artwork), set once at build. The material brightens with the audio
 * level every frame, lighting up every instance on a hit. */
export const colorInstancesPreset: VisualizerPreset = {
  id: 'COLOR_INSTANCES',
  description: 'Instanced particles on flowing paths, tuned to your palette.',
  build(scene, scheme): PresetScene {
    const geometry = new THREE.IcosahedronGeometry(0.05, 0);
    const material = new THREE.MeshBasicMaterial({ toneMapped: false });
    const mesh = new THREE.InstancedMesh(geometry, material, INSTANCE_COUNT);
    const dummy = new THREE.Object3D();
    const seeds = new Float32Array(INSTANCE_COUNT);
    const instanceColor = new THREE.Color();

    for (let index = 0; index < INSTANCE_COUNT; index += 1) {
      seeds[index] = Math.random() * TAU;
      paletteGradient(scheme, index / INSTANCE_COUNT, instanceColor);
      mesh.setColorAt(index, instanceColor);
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    scene.add(mesh);

    return {
      update: (elapsed, level) => {
        for (let index = 0; index < INSTANCE_COUNT; index += 1) {
          const seed = seeds[index] ?? 0;
          const radius = 1.4 + (index % 40) * 0.06;
          const angle = seed + elapsed * (0.12 + level * 0.35);
          dummy.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle * 1.7 + seed) * 1.6,
            Math.sin(angle) * radius,
          );
          dummy.scale.setScalar(0.6 + level * 0.9);
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        material.color.setScalar(Math.min(1, 0.65 + level * 0.35));
      },
    };
  },
};
