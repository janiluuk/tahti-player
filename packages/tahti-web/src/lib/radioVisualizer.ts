import {
  ALL_VISUALIZER_MODES,
  type VisualizerMode,
} from '@tahti-player/visualizer';

export function radioVisualizerPreset(
  key: string,
  preset?: string | null,
): VisualizerMode {
  const saved = preset?.toLowerCase() as VisualizerMode;
  if (ALL_VISUALIZER_MODES.includes(saved)) {
    return saved;
  }
  let hash = 0;
  for (const char of key) {
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  }
  return ALL_VISUALIZER_MODES[(hash >>> 0) % ALL_VISUALIZER_MODES.length]!;
}

/** Slow, ambient modes for the radio player. Beat-driven modes (spectrum,
 * oscilloscope, radial, quantum) jump on every transient, which reads as
 * frantic behind a player people keep open for hours. */
export const CALM_RADIO_MODES: readonly VisualizerMode[] = [
  'orb',
  'cymatics',
  'landscape-chrome',
  'landscape-ferrofluid',
  'rings',
  'sunburst',
];

/** The radio player's visualizer moves to another calm mode with each new
 * track; the same station and track always land on the same mode. */
export function radioVisualizerRotation(
  stationKey: string,
  trackKey: string | null | undefined,
): VisualizerMode {
  let hash = 0;
  for (const char of `${stationKey}:${trackKey ?? ''}`) {
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  }
  return CALM_RADIO_MODES[(hash >>> 0) % CALM_RADIO_MODES.length]!;
}
