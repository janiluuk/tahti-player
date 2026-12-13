import { useTranslation } from '@tahti-player/i18n';
import { Button, Toggle, Tooltip } from '@tahti-player/ui';

import {
  BACKGROUND_VISUAL_PRESETS,
  type ColorScheme,
} from '../../api/channel-design';
import { visualizerMetadata } from '../../plugins/visualizers/meta';
import { Eyebrow } from '../tahti/Eyebrow';
import { ColorSchemeFields } from './ColorSchemeFields';

type Props = {
  useBackgroundGradient: boolean;
  onUseBackgroundGradient: (enabled: boolean) => void;
  backgroundScheme: ColorScheme;
  onBackgroundSchemeChange: (next: ColorScheme) => void;
  backgroundVisualPreset: string | null | undefined;
  onBackgroundVisualPreset: (preset: string) => void;
};

/** Separate page palette toggle + ambient background visualizer picker. */
export function BackdropBackgroundExtras({
  useBackgroundGradient,
  onUseBackgroundGradient,
  backgroundScheme,
  onBackgroundSchemeChange,
  backgroundVisualPreset,
  onBackgroundVisualPreset,
}: Props) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <section className="flex flex-col gap-4">
      <Toggle
        checked={useBackgroundGradient}
        onChange={onUseBackgroundGradient}
        label={t('channel:backdropExtras.fullSeparateBackgroundPalette')}
        description={t(
          'channel:backdropExtras.optionalEditEveryBackgroundColor',
        )}
        showLabel
        labelClassName="border-border bg-background-secondary/40 items-start gap-3 rounded-lg border p-3 font-semibold"
      />
      {useBackgroundGradient ? (
        <ColorSchemeFields
          scheme={backgroundScheme}
          onChange={onBackgroundSchemeChange}
          variant="generic"
        />
      ) : (
        <p className="text-foreground-secondary text-xs">
          {t('channel:backdropExtras.thePageCurrentlyMatchesThe')}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Eyebrow>{t('channel:backdropExtras.backgroundVisualizer')}</Eyebrow>
        <p className="text-foreground-secondary text-xs">
          {t('channel:backdropExtras.ambientWebglBehindTheArtist')}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BACKGROUND_VISUAL_PRESETS.map((preset) => {
            const meta = visualizerMetadata(preset);
            const Icon = meta.Icon;
            const selected =
              (backgroundVisualPreset ?? 'INTERACTIVE_POINTS') === preset;
            return (
              <Tooltip
                key={preset}
                content={meta.description}
                side="top"
                wrapperClassName="flex"
                multiline
              >
                <Button
                  aria-description={meta.description}
                  variant="plain"
                  size="flexible"
                  type="button"
                  aria-label={`${preset.replace(/_/g, ' ')} background visualizer`}
                  aria-pressed={selected}
                  onClick={() => onBackgroundVisualPreset(preset)}
                  className={`border-border flex flex-col items-start gap-1 rounded-md border p-2 text-left text-xs whitespace-normal transition-transform hover:scale-[1.02] active:scale-100 ${
                    selected
                      ? 'border-primary bg-primary/10 ring-primary ring-1'
                      : 'bg-background-secondary/40'
                  }`}
                >
                  <Icon size={16} aria-hidden className="opacity-80" />
                  <span className="font-semibold tracking-wide uppercase">
                    {preset.replace(/_/g, ' ')}
                  </span>
                </Button>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </section>
  );
}
