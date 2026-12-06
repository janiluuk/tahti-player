import {
  Boxes,
  CircleDot,
  Cloud,
  Droplets,
  Flashlight,
  Grid3x3,
  Grip,
  Layers,
  Orbit,
  ScanEye,
  Slash,
  Sparkles,
  Spline,
  Square,
  Sun,
  Target,
  Waves,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';

import type { VisualPreset } from '../../api/channel-design';

export type VisualizerMetadata = {
  description: string;
  Icon: LucideIcon;
  audioReactive: boolean;
};

/** Single source of truth for visualizer display copy and icons. */
export const VISUALIZER_METADATA: Record<VisualPreset, VisualizerMetadata> = {
  MINIMAL: {
    description: 'No animated background — solid color only.',
    Icon: Slash,
    audioReactive: false,
  },
  WATER_RIPPLE: {
    description: 'Calm pond ripples that breathe gently with the music.',
    Icon: Droplets,
    audioReactive: true,
  },
  WAVEFORM_BARS: {
    description: 'A quiet mirror of water with soft horizontal swells.',
    Icon: Waves,
    audioReactive: true,
  },
  PARTICLE_FIELD: {
    description: 'Fine glass water that shimmers lightly with the beat.',
    Icon: CircleDot,
    audioReactive: true,
  },
  AURORA: {
    description: 'Flowing aurora-style color bands.',
    Icon: Sparkles,
    audioReactive: true,
  },
  REACTIVE_GRID: {
    description: 'Pulsing grid lines that react to the mix.',
    Icon: Grid3x3,
    audioReactive: true,
  },
  CLOUDSCAPE: {
    description: 'Slow-moving cloud gradients.',
    Icon: Cloud,
    audioReactive: true,
  },
  LINE_TANGLE: {
    description: 'Tangled line art that reacts to levels.',
    Icon: Spline,
    audioReactive: true,
  },
  BACKDROP_BOX: {
    description: 'Boxed grid backdrop, subtle motion.',
    Icon: Square,
    audioReactive: true,
  },
  LENS_FLARES: {
    description: 'Soft lens-flare glints over the artwork.',
    Icon: Sun,
    audioReactive: true,
  },
  IES_SPOTLIGHT: {
    description: 'Spotlight-style beam sweep.',
    Icon: Flashlight,
    audioReactive: true,
  },
  INTERACTIVE_POINTS: {
    description: 'A point grid that ripples outward with the beat.',
    Icon: Grip,
    audioReactive: true,
  },
  FAT_LINES: {
    description: 'Thick ribbon lines that bounce with the beat.',
    Icon: Waypoints,
    audioReactive: true,
  },
  VIDEO_KINECT: {
    description: 'A depth-cloud scan of the channel artwork.',
    Icon: ScanEye,
    audioReactive: true,
  },
  BACKDROP_AREA: {
    description: 'A glowing backdrop with camera kicks on the beat.',
    Icon: Layers,
    audioReactive: true,
  },
  COLOR_INSTANCES: {
    description: 'Instanced particles on flowing paths, tuned to your palette.',
    Icon: CircleDot,
    audioReactive: true,
  },
  TUNNEL_FLYTHROUGH: {
    description: 'Fly through a glowing tunnel that speeds up with the music.',
    Icon: Target,
    audioReactive: true,
  },
  ORBITING_RINGS: {
    description: 'A planet with rings that pulse and tilt with the bass.',
    Icon: Orbit,
    audioReactive: true,
  },
  CUBE_FIELD: {
    description: 'A field of cubes that jump on every beat.',
    Icon: Boxes,
    audioReactive: true,
  },
};

export function visualizerMetadata(id: string): VisualizerMetadata {
  return (
    VISUALIZER_METADATA[id as VisualPreset] ?? VISUALIZER_METADATA.WATER_RIPPLE
  );
}

export function visualizerSupportsAudioReactive(id: string): boolean {
  return visualizerMetadata(id).audioReactive;
}
