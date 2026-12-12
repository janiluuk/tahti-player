import * as THREE from 'three';

import { paletteColor } from '../shared';
import type { PresetScene, VisualizerPreset } from '../types';

export const ORBIT_RING_COUNT = 3;
const MOON_COUNT = 5;

export const orbitingRingsPreset: VisualizerPreset = {
  id: 'ORBITING_RINGS',
  description: 'A planet with rings that pulse and tilt with the bass.',
  build(scene, scheme): PresetScene {
    const group = new THREE.Group();
    group.rotation.x = 0.35;
    group.scale.setScalar(1.7);

    const planetMaterial = new THREE.MeshStandardMaterial({
      color: scheme.accent,
      emissive: scheme.accent,
      emissiveIntensity: 0.2,
      roughness: 0.55,
    });
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 48, 32),
      planetMaterial,
    );
    group.add(planet);

    const rings = Array.from({ length: ORBIT_RING_COUNT }, (_, index) => {
      const inner = 1.25 + index * 0.42;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, inner + 0.22 - index * 0.04, 96),
        new THREE.MeshBasicMaterial({
          color: paletteColor(scheme, index + 1),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55 - index * 0.1,
          toneMapped: false,
        }),
      );
      ring.rotation.x = Math.PI / 2 - 0.2 + index * 0.08;
      group.add(ring);
      return ring;
    });

    const moonGeometry = new THREE.SphereGeometry(0.07, 12, 8);
    const moonMaterial = new THREE.MeshBasicMaterial({
      color: scheme.highlight,
      toneMapped: false,
    });
    const moons = Array.from({ length: MOON_COUNT }, (_, index) => {
      const moon = new THREE.Mesh(moonGeometry, moonMaterial);
      group.add(moon);
      return { moon, radius: 2.6 + index * 0.35, speed: 0.5 - index * 0.06 };
    });

    const key = new THREE.PointLight(scheme.highlight, 30, 20);
    key.position.set(3, 2, 4);
    group.add(key);
    group.add(new THREE.AmbientLight(0xffffff, 0.35));
    scene.add(group);

    return {
      update: (elapsed, level) => {
        planet.rotation.y = elapsed * 0.15;
        planetMaterial.emissiveIntensity = 0.2 + level * 0.8;
        rings.forEach((ring, index) => {
          ring.rotation.z = elapsed * (0.05 + index * 0.03);
          const pulse = 1 + level * (0.12 + index * 0.06);
          ring.scale.set(pulse, pulse, 1);
          ring.rotation.y =
            Math.sin(elapsed * 0.3 + index) * 0.08 * (1 + level * 3);
        });
        moons.forEach(({ moon, radius, speed }, index) => {
          const angle = elapsed * speed + index * 1.3;
          moon.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle * 0.7) * 0.4,
            Math.sin(angle) * radius,
          );
        });
        group.rotation.z = Math.sin(elapsed * 0.1) * 0.1 + level * 0.06;
      },
    };
  },
};
