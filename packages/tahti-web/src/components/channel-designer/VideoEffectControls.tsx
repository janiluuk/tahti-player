import { useTranslation } from '@tahti-player/i18n';
import { Select, Slider, Toggle } from '@tahti-player/ui';

import {
  VIDEO_EFFECT_IDS,
  type VideoEffectId,
  type VideoEffectSettings,
} from '../../lib/videoEffects';

type Props = {
  effect: VideoEffectSettings | null;
  disabled?: boolean;
  onChange: (effect: VideoEffectSettings | null) => void;
};

const NONE = 'NONE';

/** Picks a WebGL effect drawn over the channel's background video, with its
 * strength, speed and whether it follows the music. */
export function VideoEffectControls({ effect, disabled, onChange }: Props) {
  const { t } = useTranslation(['web', 'channel']);
  const labels: Record<VideoEffectId, string> = {
    CHROMA_DRIFT: t('channel:videoEffects.chromaDrift'),
    KALEIDOSCOPE: t('channel:videoEffects.kaleidoscope'),
    MOSAIC: t('channel:videoEffects.mosaic'),
    EDGE_GLOW: t('channel:videoEffects.edgeGlow'),
    LIQUID: t('channel:videoEffects.liquid'),
  };
  const update = (patch: Partial<VideoEffectSettings>) => {
    if (effect) {
      onChange({ ...effect, ...patch });
    }
  };

  return (
    <div className="flex flex-col gap-3" data-testid="video-effect-controls">
      <Select
        label={t('channel:videoEffects.label')}
        description={t('channel:videoEffects.description')}
        disabled={disabled}
        options={[
          { id: NONE, label: t('channel:videoEffects.none') },
          ...VIDEO_EFFECT_IDS.map((id) => ({ id, label: labels[id] })),
        ]}
        value={effect?.id ?? NONE}
        onValueChange={(value) =>
          onChange(
            value === NONE
              ? null
              : {
                  id: value as VideoEffectId,
                  intensity: effect?.intensity ?? 1,
                  speed: effect?.speed ?? 1,
                  audioReactive: effect?.audioReactive ?? true,
                },
          )
        }
      />
      {effect ? (
        <>
          <Slider
            label={t('channel:tuningSliders.intensity')}
            min={0.25}
            max={2}
            step={0.05}
            unit="×"
            value={effect.intensity}
            onValueChange={(intensity) => update({ intensity })}
          />
          <Slider
            label={t('channel:tuningSliders.speed')}
            min={0.25}
            max={2}
            step={0.05}
            unit="×"
            value={effect.speed}
            onValueChange={(speed) => update({ speed })}
          />
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>{t('channel:tuningSlidersText.audioReactive')}</span>
            <Toggle
              label={t('channel:tuningSlidersText.audioReactive')}
              checked={effect.audioReactive}
              onChange={(audioReactive) => update({ audioReactive })}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
