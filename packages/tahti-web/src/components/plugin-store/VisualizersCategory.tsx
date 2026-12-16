import { Link } from '@tanstack/react-router';
import { Eye, SettingsIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Box,
  Button,
  Dialog,
  PluginStoreItem,
  Slider,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  DEFAULT_VISUAL_PRESET_SETTINGS,
  fetchChannelVisual,
  parseVisualSettingsMap,
  patchChannelVisual,
  resolveVisualPresetSettings,
  VISUAL_PRESETS,
  type VisualPresetSettings,
  type VisualSettingsMap,
} from '../../api/channel-design';
import {
  visualizerMetadata,
  visualizerSupportsAudioReactive,
} from '../../plugins/visualizers/meta';
import { useSettingsModalStore } from '../../stores/settingsModalStore';
import { ChannelVisualizer } from '../ChannelVisualizer';
import { ColorfulAddonIcon, type AddonIconTone } from './ColorfulAddonIcon';

function visualizerDescription(id: string): string {
  return visualizerMetadata(id).description;
}

function presetLabel(id: string): string {
  return id
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function VisualizersCategory() {
  const { t } = useTranslation(['web', 'settings']);
  const [preset, setPreset] = useState<string | null>(null);
  const [previewPreset, setPreviewPreset] = useState<string>('AURORA');
  const [settingsMap, setSettingsMap] = useState<VisualSettingsMap>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [configurationPreset, setConfigurationPreset] = useState<string | null>(
    null,
  );

  useEffect(() => {
    void fetchChannelVisual().then((r) => {
      setPreset(r.data.visualPreset);
      setPreviewPreset(r.data.visualPreset);
      setSettingsMap(parseVisualSettingsMap(r.data.visualSettingsJson));
    });
  }, []);

  const usePreset = (id: string) => {
    setSaving(id);
    void patchChannelVisual({ visualPreset: id }).then((r) => {
      setSaving(null);
      if (r.ok) {
        setPreset(id);
      }
    });
  };

  const saveTuning = (id: string, next: VisualPresetSettings) => {
    const nextMap = { ...settingsMap, [id]: next };
    setSettingsMap(nextMap);
    void patchChannelVisual({ visualSettings: nextMap });
  };

  const previewSettings = resolveVisualPresetSettings(
    settingsMap,
    previewPreset,
  );
  const configurationSettings = configurationPreset
    ? resolveVisualPresetSettings(settingsMap, configurationPreset)
    : null;

  return (
    <div className="flex flex-col gap-4">
      <Box variant="secondary" className="overflow-hidden p-0">
        <div className="relative h-64 min-h-52">
          {previewPreset === 'MINIMAL' ? (
            <div className="bg-background text-foreground-secondary flex h-full items-center justify-center text-sm">
              {t('settings:themesCategory.noAnimatedBackground')}
            </div>
          ) : (
            <ChannelVisualizer
              animateWhenIdle
              preset={previewPreset}
              visualSettingsJson={JSON.stringify(settingsMap)}
              className="h-full w-full"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 text-white">
            <div>
              <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                {presetLabel(previewPreset)}
                {visualizerSupportsAudioReactive(previewPreset) ? (
                  <Badge variant="pill" color="blue">
                    {t('settings:themesCategory.audioReactive')}
                  </Badge>
                ) : null}
              </p>
              <p className="text-xs text-white/75">
                {visualizerDescription(previewPreset)}
              </p>
            </div>
            <Eye size={18} aria-hidden />
          </div>
        </div>
        {visualizerSupportsAudioReactive(previewPreset) ? (
          <div className="border-border flex items-center justify-between gap-3 border-t px-4 py-3">
            <span className="text-foreground-secondary text-xs">
              {t('settings:themesCategory.audioReactivity')}
              <span className="text-foreground-tertiary ml-1">
                (let the visualizer respond to the playing track)
              </span>
            </span>
            <Toggle
              label={t('settings:themesCategory.audioReactivity')}
              checked={previewSettings.audioReactive}
              onChange={(checked) =>
                saveTuning(previewPreset, {
                  ...previewSettings,
                  audioReactive: checked,
                })
              }
            />
          </div>
        ) : null}
      </Box>

      <div className="flex flex-col gap-2">
        {VISUAL_PRESETS.map((id, index) => {
          const active = preset === id;
          const selected = previewPreset === id;
          const metadata = visualizerMetadata(id);
          const Icon = metadata.Icon;
          return (
            <PluginStoreItem
              key={id}
              icon={
                <ColorfulAddonIcon
                  tone={
                    (['purple', 'cyan', 'orange', 'blue', 'green'][index % 5] ??
                      'purple') as AddonIconTone
                  }
                >
                  <Icon size={22} />
                </ColorfulAddonIcon>
              }
              name={presetLabel(id)}
              author="Tahti"
              description={metadata.description}
              categories={[
                ...(metadata.audioReactive
                  ? [t('tooltips.audioReactive')]
                  : []),
                ...(selected ? [t('tooltips.preview')] : []),
              ]}
              isInstalled={active}
              isInstalling={saving === id}
              onInstall={() => {
                setPreviewPreset(id);
                void usePreset(id);
              }}
              labels={{
                install: t('uiStringsBatch41.useVisualizer'),
                installing: t('uiStringsBatch41.applyingVisualizer'),
                installed: t('uiStringsBatch41.visualizerInUse'),
              }}
              className={
                selected
                  ? 'border-primary ring-primary/40 ring-2 ring-inset'
                  : undefined
              }
              onClick={() => setPreviewPreset(id)}
              accessory={
                id === 'MINIMAL' ? undefined : (
                  <Tooltip
                    content={t('tooltips.configureNamed', {
                      name: presetLabel(id),
                    })}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={t('tooltips.configureNamed', {
                        name: presetLabel(id),
                      })}
                      onClick={(event) => {
                        event.stopPropagation();
                        setPreviewPreset(id);
                        setConfigurationPreset(id);
                      }}
                    >
                      <SettingsIcon size={15} aria-hidden />
                    </Button>
                  </Tooltip>
                )
              }
            />
          );
        })}
      </div>

      {configurationPreset && configurationSettings ? (
        <Dialog.Root
          isOpen
          onClose={() => setConfigurationPreset(null)}
          className="max-w-lg"
        >
          <Dialog.Title>
            {t('tooltips.configureNamed', {
              name: presetLabel(configurationPreset),
            })}
          </Dialog.Title>
          <Dialog.Description>
            {t('settings:themesCategory.tuneThisVisualizerWhileIts')}
          </Dialog.Description>
          <div className="flex flex-col gap-4">
            <div>
              <Slider
                label={t('settings:themesCategory.speed')}
                min={0.25}
                max={2}
                step={0.05}
                value={configurationSettings.speed}
                showValue
                onValueChange={(value) =>
                  saveTuning(configurationPreset, {
                    ...configurationSettings,
                    speed: value,
                  })
                }
              >
                <Slider.Surface>
                  <Slider.Track />
                  <Slider.RangeInput />
                </Slider.Surface>
              </Slider>
              <p className="text-foreground-secondary mt-1 text-xs">
                {t('settings:themesCategory.controlsHowQuicklyTheShapes')}
              </p>
            </div>
            <div>
              <Slider
                label={t('settings:themesCategory.intensity')}
                min={0.25}
                max={2}
                step={0.05}
                value={configurationSettings.intensity}
                showValue
                onValueChange={(value) =>
                  saveTuning(configurationPreset, {
                    ...configurationSettings,
                    intensity: value,
                  })
                }
              >
                <Slider.Surface>
                  <Slider.Track />
                  <Slider.RangeInput />
                </Slider.Surface>
              </Slider>
              <p className="text-foreground-secondary mt-1 text-xs">
                {t('settings:themesCategory.controlsHowStronglyTheScene')}
              </p>
            </div>
            <div>
              <Slider
                label={t('settings:themesCategory.scale')}
                min={0.5}
                max={2}
                step={0.05}
                value={configurationSettings.scale}
                showValue
                onValueChange={(value) =>
                  saveTuning(configurationPreset, {
                    ...configurationSettings,
                    scale: value,
                  })
                }
              >
                <Slider.Surface>
                  <Slider.Track />
                  <Slider.RangeInput />
                </Slider.Surface>
              </Slider>
              <p className="text-foreground-secondary mt-1 text-xs">
                {t('settings:themesCategory.growsOrShrinksTheWhole')}
              </p>
            </div>
            {visualizerSupportsAudioReactive(configurationPreset) ? (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span>
                  {t('settings:themesCategory.audioReactivity')}
                  <span className="text-foreground-secondary ml-1 text-xs">
                    (respond to the playing track, instead of a gentle idle
                    animation)
                  </span>
                </span>
                <Toggle
                  label={t('settings:themesCategory.audioReactivity')}
                  checked={configurationSettings.audioReactive}
                  onChange={(checked) =>
                    saveTuning(configurationPreset, {
                      ...configurationSettings,
                      audioReactive: checked,
                    })
                  }
                />
              </div>
            ) : null}
            <Button
              size="sm"
              variant="text"
              className="self-start"
              onClick={() =>
                saveTuning(configurationPreset, DEFAULT_VISUAL_PRESET_SETTINGS)
              }
            >
              {t('settings:themesCategory.resetToDefault')}
            </Button>
          </div>
          <Dialog.Actions>
            <Dialog.Close>{t('settings:themesCategory.done')}</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Root>
      ) : null}
      <p className="text-foreground-secondary text-xs">
        {t('settings:themesCategory.channelDesignHint')}{' '}
        <Link
          to="/studio/channel/$section"
          params={{ section: 'design' }}
          className="underline underline-offset-2"
          onClick={() => useSettingsModalStore.getState().close()}
        >
          {t('settings:themesCategory.channelDesignLink')}
        </Link>
      </p>
    </div>
  );
}
