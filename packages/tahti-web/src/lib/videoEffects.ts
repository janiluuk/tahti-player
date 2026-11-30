import type { VisualSettingsMap } from '../api/channel-design';

export const VIDEO_EFFECT_IDS = [
  'CHROMA_DRIFT',
  'KALEIDOSCOPE',
  'MOSAIC',
  'EDGE_GLOW',
  'LIQUID',
] as const;
export type VideoEffectId = (typeof VIDEO_EFFECT_IDS)[number];

export type VideoEffectSettings = {
  id: VideoEffectId;
  intensity: number;
  speed: number;
  audioReactive: boolean;
};

/** The API has no field for a video effect, so the choice rides in the
 * channel's `visualSettings` map under this prefix, the same way viz packs
 * use `pack:` (`channelVizPacks.ts`). */
const VIDEO_EFFECT_KEY_PREFIX = 'videofx:';

function isVideoEffectId(value: string): value is VideoEffectId {
  return (VIDEO_EFFECT_IDS as readonly string[]).includes(value);
}

export function isVideoEffectKey(key: string): boolean {
  return key.startsWith(VIDEO_EFFECT_KEY_PREFIX);
}

export function videoEffectFromMap(
  map: VisualSettingsMap | null | undefined,
): VideoEffectSettings | null {
  for (const [key, value] of Object.entries(map ?? {})) {
    if (!isVideoEffectKey(key)) {
      continue;
    }
    const id = key.slice(VIDEO_EFFECT_KEY_PREFIX.length);
    if (!isVideoEffectId(id)) {
      continue;
    }
    return {
      id,
      intensity: value?.intensity ?? 1,
      speed: value?.speed ?? 1,
      audioReactive: value?.audioReactive ?? true,
    };
  }
  return null;
}

export function videoEffectFromJson(
  json: string | null | undefined,
): VideoEffectSettings | null {
  if (!json) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? videoEffectFromMap(parsed as VisualSettingsMap)
      : null;
  } catch {
    return null;
  }
}

export function withVideoEffect(
  map: VisualSettingsMap,
  effect: VideoEffectSettings | null,
): VisualSettingsMap {
  const next: VisualSettingsMap = {};
  for (const [key, value] of Object.entries(map)) {
    if (!isVideoEffectKey(key)) {
      next[key] = value;
    }
  }
  if (effect) {
    next[`${VIDEO_EFFECT_KEY_PREFIX}${effect.id}`] = {
      intensity: effect.intensity,
      speed: effect.speed,
      audioReactive: effect.audioReactive,
    };
  }
  return next;
}
