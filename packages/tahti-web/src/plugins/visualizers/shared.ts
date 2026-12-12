import * as THREE from 'three';

import type { VisualizerScheme } from './types';

export const TAU = Math.PI * 2;

/** Radial-gradient sprite/point texture shared by every preset that draws
 * glowing points or sprites (particles, clouds, flares). */
export function createGlowTexture(color: string) {
  const textureSize = 128;
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;
  const context = canvas.getContext('2d');

  if (context) {
    const gradient = context.createRadialGradient(
      textureSize / 2,
      textureSize / 2,
      0,
      textureSize / 2,
      textureSize / 2,
      textureSize / 2,
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.18, color);
    gradient.addColorStop(1, 'transparent');
    context.fillStyle = gradient;
    context.fillRect(0, 0, textureSize, textureSize);
  }

  return new THREE.CanvasTexture(canvas);
}

/** The colours a preset spreads across its elements: the cover's palette
 * when the visualizer follows artwork, else the channel's accent and
 * highlight. */
export function schemePalette(scheme: VisualizerScheme): string[] {
  return scheme.palette && scheme.palette.length >= 2
    ? scheme.palette
    : [scheme.accent, scheme.highlight];
}

/** Colour `index` of the palette, wrapping around. */
export function paletteColor(scheme: VisualizerScheme, index: number): string {
  const palette = schemePalette(scheme);
  return palette[index % palette.length]!;
}

/** Sets `target` to the point `t` (0 to 1) along a gradient through every
 * palette colour, and returns it. */
export function paletteGradient(
  scheme: VisualizerScheme,
  t: number,
  target: THREE.Color,
): THREE.Color {
  const palette = schemePalette(scheme);
  const at = Math.min(1, Math.max(0, t)) * (palette.length - 1);
  const from = Math.floor(at);
  const to = Math.min(palette.length - 1, from + 1);
  return target
    .set(palette[from]!)
    .lerp(new THREE.Color(palette[to]!), at - from);
}
