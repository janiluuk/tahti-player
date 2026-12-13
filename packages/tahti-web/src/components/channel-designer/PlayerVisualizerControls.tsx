import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlaySquareIcon,
  SettingsIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, PluginItem, Tooltip } from '@tahti-player/ui';

import type { VisualPreset } from '../../api/channel-design';
import { visualizerMetadata } from '../../plugins/visualizers/meta';
import { Eyebrow } from '../tahti/Eyebrow';
import { ChannelVizPackPicker } from './ChannelVizPackPicker';

type Props = {
  activeVisualizer: Exclude<VisualPreset, 'MINIMAL'>;
  visualizerEnabled: boolean;
  showSettings: boolean;
  /** Tuning sliders when docked (owned by ChannelDesigner). */
  tuningSlot?: ReactNode;
  onOpenPicker: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleSettings: () => void;
  onToggleEnabled: () => void;
  vizPackId?: string | null;
  /** Omit to hide the show-pack picker. */
  onVizPackChange?: (packId: string | null) => void;
};

/** Player tab → Visualizer: preset chrome + optional tuning dock. */
export function PlayerVisualizerControls({
  activeVisualizer,
  visualizerEnabled,
  showSettings,
  tuningSlot,
  onOpenPicker,
  onPrevious,
  onNext,
  onToggleSettings,
  onToggleEnabled,
  vizPackId = null,
  onVizPackChange,
}: Props) {
  const { t } = useTranslation(['web', 'channel']);
  const meta = visualizerMetadata(activeVisualizer);
  const label = activeVisualizer.replace(/_/g, ' ');

  return (
    <section
      className="flex flex-col gap-4"
      data-testid="channel-player-visualizer"
    >
      <PluginItem
        icon={
          <Button
            variant="plain"
            size="flexible"
            type="button"
            className="hover:bg-background-secondary flex size-full items-center justify-center rounded-lg whitespace-normal transition-colors active:scale-100"
            aria-label={t('channel:playerVisualizerControls.chooseVisualizer')}
            onClick={onOpenPicker}
          >
            <meta.Icon size={22} aria-hidden />
          </Button>
        }
        name={
          <span className="inline-flex flex-wrap items-center gap-2 text-base">
            {label}
            {meta.audioReactive ? (
              <Badge variant="pill" color="blue">
                {t('channel:playerVisualizerControls.audioReactive')}
              </Badge>
            ) : null}
          </span>
        }
        description={meta.description}
        descriptionBelow
        className={`ring-primary bg-primary/10 ring-2 ring-inset ${
          !visualizerEnabled ? 'opacity-50 grayscale' : ''
        }`}
        rightAccessory={
          <div className="flex items-center gap-1">
            <Tooltip
              content={t('channel:playerVisualizerControls.previousVisualizer')}
              side="top"
            >
              <Button
                size="icon-sm"
                variant="text"
                disabled={!visualizerEnabled}
                onClick={onPrevious}
                aria-label={t(
                  'channel:playerVisualizerControls.previousVisualizer',
                )}
              >
                <ChevronLeftIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
            <Tooltip
              content={t('channel:playerVisualizerControls.nextVisualizer')}
              side="top"
            >
              <Button
                size="icon-sm"
                variant="text"
                disabled={!visualizerEnabled}
                onClick={onNext}
                aria-label={t(
                  'channel:playerVisualizerControls.nextVisualizer',
                )}
              >
                <ChevronRightIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
            <Tooltip
              content={t(
                'channel:playerVisualizerControlsLabels.configureLabel',
                {
                  label,
                },
              )}
              side="top"
            >
              <Button
                size="icon-sm"
                variant={showSettings ? 'default' : 'text'}
                disabled={!visualizerEnabled}
                aria-pressed={showSettings}
                aria-label={t(
                  'channel:playerVisualizerControlsLabels.configureLabel',
                  {
                    label,
                  },
                )}
                onClick={onToggleSettings}
              >
                <SettingsIcon size={15} aria-hidden />
              </Button>
            </Tooltip>
            <Tooltip
              content={
                visualizerEnabled
                  ? t(
                      'channel:playerVisualizerControlsStates.disableVisualizer',
                    )
                  : t('channel:playerVisualizerControlsStates.enableVisualizer')
              }
              side="top"
            >
              <Button
                size="icon-sm"
                variant={visualizerEnabled ? 'default' : 'secondary'}
                aria-pressed={visualizerEnabled}
                aria-label={
                  visualizerEnabled
                    ? t(
                        'channel:playerVisualizerControlsStates.disableVisualizer',
                      )
                    : t(
                        'channel:playerVisualizerControlsStates.enableVisualizer',
                      )
                }
                onClick={onToggleEnabled}
              >
                {visualizerEnabled ? (
                  <CheckIcon size={15} aria-hidden />
                ) : (
                  <PlaySquareIcon size={15} aria-hidden />
                )}
              </Button>
            </Tooltip>
          </div>
        }
      />
      {tuningSlot ? (
        <div className="border-border flex flex-col gap-4 rounded-lg border p-3">
          <Eyebrow>
            {t('channel:playerVisualizerControls.tuneLabel', { label })}
          </Eyebrow>
          {tuningSlot}
        </div>
      ) : null}
      {onVizPackChange ? (
        <ChannelVizPackPicker
          value={vizPackId}
          onChange={onVizPackChange}
          disabled={!visualizerEnabled}
        />
      ) : null}
    </section>
  );
}
