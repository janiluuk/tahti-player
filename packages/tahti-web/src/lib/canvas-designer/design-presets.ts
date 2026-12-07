import { i18n } from '@tahti-player/i18n';

export type CanvasDesignPreset = {
  id: string;
  label: string;
  description: string;
  symmetryAxes: number;
  trailLength: number;
  baseAngle: number;
  decayRate: number;
  noiseFactor: number;
  colorShiftSpeed: number;
  maxStrokeWidth: number;
};

/** Name and description are getters, so they follow a language switch. */
type PresetId =
  'weave-silk' | 'kaleidoscope' | 'mandala' | 'spirograph' | 'nebula';

function preset(
  id: PresetId,
  config: Omit<CanvasDesignPreset, 'id' | 'label' | 'description'>,
): CanvasDesignPreset {
  return {
    id,
    ...config,
    get label() {
      return i18n.t(`studio:coverArtStyles.${id}.label`);
    },
    get description() {
      return i18n.t(`studio:coverArtStyles.${id}.description`);
    },
  };
}

export const DESIGN_PRESETS: CanvasDesignPreset[] = [
  preset('weave-silk', {
    symmetryAxes: 8,
    trailLength: 0.975,
    baseAngle: 0.35,
    decayRate: 0.002,
    noiseFactor: 1.6,
    colorShiftSpeed: 0.008,
    maxStrokeWidth: 4,
  }),
  preset('kaleidoscope', {
    symmetryAxes: 6,
    trailLength: 0.985,
    baseAngle: 0.25,
    decayRate: 0.004,
    noiseFactor: 1.0,
    colorShiftSpeed: 0.015,
    maxStrokeWidth: 3,
  }),
  preset('mandala', {
    symmetryAxes: 12,
    trailLength: 0.98,
    baseAngle: 0.5,
    decayRate: 0.003,
    noiseFactor: 0.8,
    colorShiftSpeed: 0.005,
    maxStrokeWidth: 2.5,
  }),
  preset('spirograph', {
    symmetryAxes: 4,
    trailLength: 0.96,
    baseAngle: 0.15,
    decayRate: 0.006,
    noiseFactor: 2.0,
    colorShiftSpeed: 0.012,
    maxStrokeWidth: 2,
  }),
  preset('nebula', {
    symmetryAxes: 5,
    trailLength: 0.99,
    baseAngle: 0.42,
    decayRate: 0.001,
    noiseFactor: 2.5,
    colorShiftSpeed: 0.003,
    maxStrokeWidth: 6,
  }),
];

export function getDesignPreset(id: string): CanvasDesignPreset {
  return DESIGN_PRESETS.find((p) => p.id === id) ?? DESIGN_PRESETS[0]!;
}
