import * as THREE from 'three';

import { TAU } from '../shared';
import type { PresetScene, VisualizerPreset } from '../types';

export const TUNNEL_RING_COUNT = 36;
export const TUNNEL_RING_SPACING = 0.9;
const RING_SEGMENTS = 48;
const RING_RADIUS = 2.2;
const NEAR_Z = 7.6;
const TUNNEL_LENGTH = TUNNEL_RING_COUNT * TUNNEL_RING_SPACING;

export function tunnelRingZ(index: number, travelled: number): number {
  const offset = (index * TUNNEL_RING_SPACING + travelled) % TUNNEL_LENGTH;
  return NEAR_Z - TUNNEL_LENGTH + offset;
}

export const tunnelFlythroughPreset: VisualizerPreset = {
  id: 'TUNNEL_FLYTHROUGH',
  description: 'Fly through a glowing tunnel that speeds up with the music.',
  build(scene, scheme): PresetScene {
    const group = new THREE.Group();
    const accent = new THREE.Color(scheme.accent);
    const highlight = new THREE.Color(scheme.highlight);
    const geometry = new THREE.TorusGeometry(
      RING_RADIUS,
      0.018,
      6,
      RING_SEGMENTS,
    );
    const rings = Array.from({ length: TUNNEL_RING_COUNT }, (_, index) => {
      const material = new THREE.MeshBasicMaterial({
        color: accent.clone().lerp(highlight, (index % 6) / 5),
        transparent: true,
        toneMapped: false,
      });
      const ring = new THREE.Mesh(geometry, material);
      group.add(ring);
      return ring;
    });
    scene.add(group);

    let travelled = 0;
    let lastElapsed = 0;

    return {
      update: (elapsed, level) => {
        const delta = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
        lastElapsed = elapsed;
        travelled += delta * (1.6 + level * 7);
        rings.forEach((ring, index) => {
          const z = tunnelRingZ(index, travelled);
          const depth = (z - (NEAR_Z - TUNNEL_LENGTH)) / TUNNEL_LENGTH;
          ring.position.set(
            Math.sin(elapsed * 0.4 + z * 0.12) * 0.5,
            Math.cos(elapsed * 0.3 + z * 0.1) * 0.35,
            z,
          );
          ring.rotation.z = elapsed * 0.2 + index * (TAU / TUNNEL_RING_COUNT);
          ring.scale.setScalar(1 + level * 0.25 * depth);
          (ring.material as THREE.MeshBasicMaterial).opacity =
            Math.min(1, depth * 1.4) * (0.45 + level * 0.55);
        });
      },
    };
  },
};
