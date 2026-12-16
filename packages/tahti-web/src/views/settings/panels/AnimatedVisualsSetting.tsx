import { useTranslation } from '@tahti-player/i18n';
import { HelpTip, Select } from '@tahti-player/ui';

import {
  ANIMATED_VISUALS,
  toAnimatedVisuals,
  usePlaybackPrefsStore,
  type AnimatedVisuals,
} from '../../../stores/playbackPrefsStore';

export function AnimatedVisualsSetting() {
  const { t } = useTranslation(['web', 'settings']);
  const value = usePlaybackPrefsStore((s) => s.animatedVisuals);
  const setValue = usePlaybackPrefsStore((s) => s.setAnimatedVisuals);
  const labels: Record<AnimatedVisuals, string> = {
    playing: t('settings:animatedVisuals.playing'),
    always: t('settings:animatedVisuals.always'),
    off: t('settings:animatedVisuals.off'),
  };
  const options = ANIMATED_VISUALS.map((id) => ({ id, label: labels[id] }));

  return (
    <div
      className="flex w-full max-w-xl flex-col gap-1.5"
      data-testid="animated-visuals-setting"
    >
      <div className="flex items-center gap-1">
        <span className="text-sm font-semibold">
          {t('settings:animatedVisuals.label')}
        </span>
        <HelpTip
          label={t('settings:animatedVisuals.helpLabel')}
          content={t('settings:animatedVisuals.description')}
        />
      </div>
      <Select
        aria-label={t('settings:animatedVisuals.label')}
        options={options}
        value={value}
        onValueChange={(next) => setValue(toAnimatedVisuals(next))}
      />
    </div>
  );
}
