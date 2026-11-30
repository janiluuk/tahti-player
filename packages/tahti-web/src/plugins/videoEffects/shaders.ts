import type { VideoEffectId } from '../../lib/videoEffects';

export const VIDEO_EFFECT_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Shared uniforms and an object-fit: cover lookup, so every effect frames
 * the video the way the plain `<video>` backdrop does. */
const HEADER = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVideo;
uniform vec2 uResolution;
uniform vec2 uVideoSize;
uniform float uTime;
uniform float uLevel;
uniform float uIntensity;
uniform vec3 uAccent;

vec2 coverUv(vec2 uv) {
  float screenAspect = uResolution.x / max(uResolution.y, 1.0);
  float videoAspect = uVideoSize.x / max(uVideoSize.y, 1.0);
  vec2 scale = screenAspect > videoAspect
    ? vec2(1.0, videoAspect / screenAspect)
    : vec2(screenAspect / videoAspect, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

vec3 sampleVideo(vec2 uv) {
  return texture2D(uVideo, clamp(coverUv(uv), 0.0, 1.0)).rgb;
}

float luma(vec3 color) {
  return dot(color, vec3(0.299, 0.587, 0.114));
}
`;

const BODIES: Record<VideoEffectId, string> = {
  CHROMA_DRIFT: /* glsl */ `
void main() {
  float amount = (0.002 + uLevel * 0.02) * uIntensity;
  vec2 direction = vec2(cos(uTime * 0.7), sin(uTime * 0.5));
  float r = sampleVideo(vUv + direction * amount).r;
  float g = sampleVideo(vUv).g;
  float b = sampleVideo(vUv - direction * amount).b;
  float scan = 0.94 + 0.06 * sin(vUv.y * uResolution.y * 1.5 + uTime * 6.0);
  gl_FragColor = vec4(vec3(r, g, b) * scan, 1.0);
}
`,
  KALEIDOSCOPE: /* glsl */ `
void main() {
  vec2 p = vUv - 0.5;
  p.x *= uResolution.x / max(uResolution.y, 1.0);
  float radius = length(p) * (1.0 - uLevel * 0.25 * uIntensity);
  float angle = atan(p.y, p.x) + uTime * 0.15;
  float segment = 6.2831853 / 6.0;
  angle = mod(angle, segment);
  angle = abs(angle - segment * 0.5);
  vec2 folded = vec2(cos(angle), sin(angle)) * radius + 0.5;
  vec3 color = sampleVideo(folded);
  gl_FragColor = vec4(color * (0.85 + uLevel * 0.3), 1.0);
}
`,
  MOSAIC: /* glsl */ `
void main() {
  float cells = mix(140.0, 24.0, clamp(uLevel * uIntensity, 0.0, 1.0));
  vec2 grid = vec2(cells * uResolution.x / max(uResolution.y, 1.0), cells);
  vec2 cell = floor(vUv * grid) / grid + 0.5 / grid;
  vec3 color = sampleVideo(cell);
  vec2 local = fract(vUv * grid);
  float edge = smoothstep(0.0, 0.08, local.x) * smoothstep(0.0, 0.08, local.y);
  gl_FragColor = vec4(color * mix(0.7, 1.0, edge), 1.0);
}
`,
  EDGE_GLOW: /* glsl */ `
void main() {
  vec2 px = 1.5 / uResolution;
  float tl = luma(sampleVideo(vUv + vec2(-px.x, px.y)));
  float tr = luma(sampleVideo(vUv + vec2(px.x, px.y)));
  float bl = luma(sampleVideo(vUv + vec2(-px.x, -px.y)));
  float br = luma(sampleVideo(vUv + vec2(px.x, -px.y)));
  float l = luma(sampleVideo(vUv + vec2(-px.x, 0.0)));
  float r = luma(sampleVideo(vUv + vec2(px.x, 0.0)));
  float t = luma(sampleVideo(vUv + vec2(0.0, px.y)));
  float b = luma(sampleVideo(vUv + vec2(0.0, -px.y)));
  float gx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
  float gy = (tl + 2.0 * t + tr) - (bl + 2.0 * b + br);
  float edge = clamp(length(vec2(gx, gy)) * (1.2 + uLevel * 2.5) * uIntensity, 0.0, 1.0);
  vec3 base = sampleVideo(vUv) * 0.45;
  gl_FragColor = vec4(base + uAccent * edge, 1.0);
}
`,
  LIQUID: /* glsl */ `
void main() {
  vec2 p = vUv - 0.5;
  float dist = length(p);
  float wave = sin(dist * 28.0 - uTime * 2.4) * (0.004 + uLevel * 0.02) * uIntensity;
  vec2 flow = vec2(
    sin(vUv.y * 9.0 + uTime * 0.8),
    cos(vUv.x * 7.0 + uTime * 0.6)
  ) * 0.006 * uIntensity;
  vec2 uv = vUv + normalize(p + 1e-4) * wave + flow;
  gl_FragColor = vec4(sampleVideo(uv), 1.0);
}
`,
};

export function videoEffectFragment(id: VideoEffectId): string {
  return `${HEADER}\n${BODIES[id]}`;
}
