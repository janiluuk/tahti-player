import {
  InfoIcon,
  PauseIcon,
  PlayIcon,
  PowerIcon,
  SettingsIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, MediaArtwork, SaveButton, Tooltip } from '@tahti-player/ui';

import type { RadioStation as PublicRadioStation } from '../../../api/radio-sources';
import type { RadioStation } from '../../../content/radioStations';
import { webT } from '../../../lib/webT';
import { RadioStationCover } from '../../RadioStationCover';

export function RadioBrowserStationRow({
  station,
  onPlay,
  isPlaying,
  isSaved,
  onToggleSave,
  onInfo,
}: {
  station: PublicRadioStation;
  onPlay: () => void;
  isPlaying: boolean;
  isSaved: boolean;
  onToggleSave: () => void;
  onInfo?: () => void;
}) {
  const { t } = useTranslation('web');
  return (
    <li className="border-border hover:bg-background-secondary flex items-center gap-2 rounded-md border p-1.5 pr-1">
      <MediaArtwork
        size="thumb"
        src={station.favicon}
        alt=""
        imageReveal={false}
        className="border-border shrink-0 rounded border"
      />
      <Button
        type="button"
        variant="text"
        className="h-auto min-w-0 flex-1 flex-col items-start p-0 text-left"
        onClick={onPlay}
      >
        <span className="w-full truncate text-sm">{station.name}</span>
        <span className="text-foreground-secondary w-full truncate text-xs">
          {station.country ?? station.tags?.[0] ?? webT()('strings50n.unknown')}
        </span>
      </Button>
      <Tooltip
        content={
          isPlaying
            ? webT()('a11yNamed.pause', { name: station.name })
            : webT()('a11yNamed.play', { name: station.name })
        }
        side="top"
      >
        <Button
          size="icon-sm"
          variant={isPlaying ? undefined : 'secondary'}
          aria-label={
            isPlaying
              ? webT()('a11yNamed.pause', { name: station.name })
              : webT()('a11yNamed.play', { name: station.name })
          }
          aria-pressed={isPlaying}
          onClick={onPlay}
        >
          {isPlaying ? (
            <PauseIcon size={14} aria-hidden />
          ) : (
            <PlayIcon size={14} aria-hidden />
          )}
        </Button>
      </Tooltip>
      {onInfo && (
        <Tooltip
          content={t('stationRowsLabels.viewNameDetails', {
            name: station.name,
          })}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={t('stationRowsLabels.viewNameDetails', {
              name: station.name,
            })}
            onClick={onInfo}
          >
            <InfoIcon size={14} aria-hidden />
          </Button>
        </Tooltip>
      )}
      <SaveButton
        size="sm"
        label={
          isSaved ? t('stationRowsStates.saved') : t('stationRowsStates.save')
        }
        onClick={onToggleSave}
        aria-label={
          isSaved
            ? webT()('a11yNamed.removeFromListen', { name: station.name })
            : webT()('strings50n.saveToListen', { name: station.name })
        }
      />
    </li>
  );
}

export function CuratedFinnishStationRow({
  station,
  enabled,
  onToggleEnable,
  onConfigure,
  onPlay,
  isPlaying,
}: {
  station: RadioStation;
  enabled: boolean;
  onToggleEnable: () => void;
  onConfigure: () => void;
  onPlay: (() => void) | null;
  isPlaying: boolean;
}) {
  const { t } = useTranslation('web');
  const sourceConfigured = Boolean(station.streamUrl);
  return (
    <li className="border-border hover:bg-background-secondary flex items-center gap-2 rounded-md border p-1.5 pr-1">
      <RadioStationCover
        src={station.logoUrl}
        label={station.name}
        stationName={station.name}
        catalogStationId={station.id}
        className="h-9 w-9 shrink-0 overflow-hidden rounded border"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start text-left">
        <span className="w-full truncate text-sm">{station.name}</span>
        <span className="text-foreground-secondary w-full truncate text-xs">
          {station.genre} · {station.bitrateKbps}kbps {station.codec}
          {sourceConfigured ? '' : ' · Needs source'}
        </span>
      </div>
      {onPlay ? (
        <Tooltip
          content={
            isPlaying
              ? t('stationRowsStates.pause')
              : t('stationRowsStates.preview')
          }
          side="top"
        >
          <Button
            type="button"
            size="icon-sm"
            variant={isPlaying ? undefined : 'secondary'}
            aria-label={
              isPlaying
                ? webT()('a11yNamed.pause', { name: station.name })
                : webT()('strings50n.previewNamed', { name: station.name })
            }
            aria-pressed={isPlaying}
            onClick={onPlay}
          >
            {isPlaying ? (
              <PauseIcon size={14} aria-hidden />
            ) : (
              <PlayIcon size={14} aria-hidden />
            )}
          </Button>
        </Tooltip>
      ) : null}
      <Tooltip content={t('stationRowsText.configureStation')} side="top">
        <Button
          type="button"
          size="icon-sm"
          variant="secondary"
          aria-label={t('stationRowsLabels.configureName', {
            name: station.name,
          })}
          onClick={onConfigure}
        >
          <SettingsIcon size={14} aria-hidden />
        </Button>
      </Tooltip>
      <Tooltip
        content={
          enabled
            ? webT()('strings50n.disableNamed', { name: station.name })
            : webT()('strings50n.enableNamed', { name: station.name })
        }
        side="top"
      >
        <Button
          type="button"
          size="icon-sm"
          variant={enabled ? 'default' : 'secondary'}
          aria-label={
            enabled
              ? webT()('strings50n.disableNamed', { name: station.name })
              : webT()('strings50n.enableNamed', { name: station.name })
          }
          aria-pressed={enabled}
          onClick={onToggleEnable}
        >
          <PowerIcon size={14} aria-hidden />
        </Button>
      </Tooltip>
    </li>
  );
}
