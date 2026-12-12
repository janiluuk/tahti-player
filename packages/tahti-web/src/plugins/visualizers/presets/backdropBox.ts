import * as THREE from 'three';

import { paletteColor } from '../shared';
import type { PresetScene, VisualizerPreset } from '../types';

export const backdropBoxPreset: VisualizerPreset = {
  id: 'BACKDROP_BOX',
  description: 'A framed backdrop panel behind your stream.',
  build(scene, scheme): PresetScene {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 3.5, 3.5),
      new THREE.MeshPhysicalMaterial({
        color: paletteColor(scheme, 0),
        emissive: paletteColor(scheme, 1),
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: 0.38,
        roughness: 0.05,
        metalness: 0.18,
        wireframe: true,
      }),
    );
    const inner = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 2.15, 2.15),
      new THREE.MeshPhysicalMaterial({
        color: paletteColor(scheme, 2),
        emissive: paletteColor(scheme, 3),
        emissiveIntensity: 0.2,
        transparent: true,
        opacity: 0.3,
        roughness: 0.08,
        metalness: 0.22,
        wireframe: true,
      }),
    );
    scene.add(box, inner);

    return {
      update: (elapsed, level) => {
        box.rotation.x = elapsed * 0.18;
        box.rotation.y = elapsed * 0.25;
        box.scale.setScalar(0.9 + level * 0.28);
        inner.rotation.x = -elapsed * 0.14;
        inner.rotation.y = -elapsed * 0.2;
        inner.scale.setScalar(0.9 + level * 0.22);
      },
    };
  },
};
