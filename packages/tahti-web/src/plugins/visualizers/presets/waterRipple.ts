import * as THREE from 'three';

import type { PresetScene, VisualizerPreset, VisualizerScheme } from '../types';

export type WaterRippleVariant = 'pond' | 'mirror' | 'glass';

type VariantTuning = {
  segments: number;
  width: number;
  height: number;
  tilt: number;
  roughness: number;
  metalness: number;
  emissive: number;
  /** Radial frequency of the main ripple. */
  radial: number;
  /** Secondary cross-wave frequency. */
  cross: number;
  /** Base drift speed (calm). */
  drift: number;
  /** How much audio level lifts the surface. */
  levelLift: number;
  /** Quiet idle bob height. */
  idleAmp: number;
};

const TUNING: Record<WaterRippleVariant, VariantTuning> = {
  pond: {
    segments: 64,
    width: 11,
    height: 7,
    tilt: -0.52,
    roughness: 0.42,
    metalness: 0.06,
    emissive: 0.05,
    radial: 1.15,
    cross: 0.85,
    drift: 0.55,
    levelLift: 0.14,
    idleAmp: 0.045,
  },
  mirror: {
    segments: 80,
    width: 12,
    height: 6.5,
    tilt: -0.62,
    roughness: 0.22,
    metalness: 0.35,
    emissive: 0.04,
    radial: 0.7,
    cross: 1.55,
    drift: 0.4,
    levelLift: 0.11,
    idleAmp: 0.035,
  },
  glass: {
    segments: 96,
    width: 10.5,
    height: 7.2,
    tilt: -0.48,
    roughness: 0.18,
    metalness: 0.55,
    emissive: 0.07,
    radial: 1.9,
    cross: 1.2,
    drift: 0.35,
    levelLift: 0.1,
    idleAmp: 0.028,
  },
};

function buildWaterRipple(
  scene: THREE.Scene,
  scheme: VisualizerScheme,
  artworkUrl: string | null | undefined,
  variant: WaterRippleVariant,
): PresetScene {
  const tune = TUNING[variant];
  const geometry = new THREE.PlaneGeometry(
    tune.width,
    tune.height,
    tune.segments,
    tune.segments,
  );
  const material = new THREE.MeshStandardMaterial({
    color: artworkUrl ? '#ffffff' : scheme.accent,
    emissive: scheme.highlight,
    emissiveIntensity: tune.emissive,
    roughness: tune.roughness,
    metalness: tune.metalness,
    side: THREE.DoubleSide,
  });
  if (artworkUrl) {
    new THREE.TextureLoader().load(artworkUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
      material.needsUpdate = true;
    });
  }
  const plane = new THREE.Mesh(geometry, material);
  plane.rotation.x = tune.tilt;
  scene.add(plane);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;

  return {
    update: (elapsed, level) => {
      const soft = level * level;
      const amp = tune.idleAmp + soft * tune.levelLift;
      const speed = tune.drift + soft * 0.25;
      for (let index = 0; index < position.count; index += 1) {
        const x = position.getX(index);
        const y = position.getY(index);
        const radius = Math.hypot(x, y);
        const radial = Math.sin(radius * tune.radial - elapsed * speed) * amp;
        const cross =
          Math.cos(x * tune.cross + y * 0.6 + elapsed * (speed * 0.7)) *
          (amp * 0.55);
        const breathe = Math.sin(elapsed * 0.22 + radius * 0.15) * (amp * 0.35);
        position.setZ(index, radial + cross + breathe);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      material.emissiveIntensity = tune.emissive + soft * 0.08;
    },
  };
}

function waterPreset(
  id: string,
  description: string,
  variant: WaterRippleVariant,
): VisualizerPreset {
  return {
    id,
    description,
    build: (scene, scheme, artworkUrl) =>
      buildWaterRipple(scene, scheme, artworkUrl, variant),
  };
}

/** Calm pond ripples — default on track artwork. */
export const waterRipplePreset = waterPreset(
  'WATER_RIPPLE',
  'Calm pond ripples that breathe gently with the music.',
  'pond',
);

/** Mirror-like horizontal water — replaces the old waveform bars slot. */
export const waterMirrorPreset = waterPreset(
  'WAVEFORM_BARS',
  'A quiet mirror of water with soft horizontal swells.',
  'mirror',
);

/** Fine glass water surface — replaces the old particle field slot. */
export const waterGlassPreset = waterPreset(
  'PARTICLE_FIELD',
  'Fine glass water that shimmers lightly with the beat.',
  'glass',
);
