import type * as THREE from 'three';

export type VisualizerScheme = {
  accent: string;
  highlight: string;
  bg: string;
  text: string;
  muted: string;
  /** Every colour of the cover art, made to glow, the largest area first
   * (accent and highlight lead it). Set only when a visualizer follows the
   * artwork; read it through `schemePalette`. */
  palette?: string[];
  /** Speed multiplier from the cover's mood: below 1 for a dark, muted
   * cover, above 1 for a bright, vivid one. */
  motion?: number;
};

/** One running Three.js scene's per-frame hook. `elapsed` is seconds
 * scaled by the user's speed setting; `level` is the current audio
 * envelope (0–1) scaled by the user's intensity setting. */
export type PresetScene = {
  update: (elapsed: number, level: number) => void;
};

/**
 * A channel visualizer preset. Owns its Three.js scene-building logic and
 * its own display copy — `ThreeVisualizer.tsx` (the WebGL host) doesn't
 * know how any individual preset renders, it just calls `build()` and
 * drives the returned `PresetScene` every frame. `MINIMAL` is a real,
 * selectable preset (see `api/channel-design.ts`'s `VISUAL_PRESETS`) but
 * has no entry here — it's a CSS-only fallback with nothing to build; see
 * `ChannelVisualizer.tsx`.
 */
export interface VisualizerPreset {
  id: string;
  description: string;
  build(
    scene: THREE.Scene,
    scheme: VisualizerScheme,
    artworkUrl?: string | null,
    /** Shared perspective camera, positioned by the host at (0, 0,
     * CAMERA_DISTANCE) — optional 4th param, only presets that move the
     * camera itself (e.g. a beat-reactive nudge) need to accept it. Reset on
     * every preset switch since `ThreeVisualizer.tsx` recreates the camera
     * per effect run. */
    camera?: THREE.PerspectiveCamera,
  ): PresetScene;
}
