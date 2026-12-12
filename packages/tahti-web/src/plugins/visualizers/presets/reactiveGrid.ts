import * as THREE from 'three';

import { paletteColor, paletteGradient } from '../shared';
import type { PresetScene, VisualizerPreset } from '../types';

export const reactiveGridPreset: VisualizerPreset = {
  id: 'REACTIVE_GRID',
  description: 'A grid that flexes with the low end.',
  build(scene, scheme): PresetScene {
    const grid = new THREE.GridHelper(
      18,
      36,
      paletteColor(scheme, 1),
      paletteColor(scheme, 0),
    );
    const pos = grid.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colorAttr = grid.geometry.getAttribute('color') as
      THREE.BufferAttribute | undefined;
    if (pos && colorAttr) {
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i += 1) {
        const t = (pos.getX(i) + pos.getZ(i) + 18) / 36;
        paletteGradient(scheme, t, tmp);
        colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      colorAttr.needsUpdate = true;
    }
    grid.rotation.x = Math.PI / 2.7;
    grid.position.y = -1.4;
    const material = grid.material as THREE.Material;
    material.transparent = true;
    material.opacity = 0.58;
    scene.add(grid);

    return {
      update: (elapsed, level) => {
        grid.position.z = (elapsed * 0.9) % 0.5;
        grid.scale.y = 1 + level * 0.35;
        material.opacity = 0.35 + level * 0.45;
      },
    };
  },
};
