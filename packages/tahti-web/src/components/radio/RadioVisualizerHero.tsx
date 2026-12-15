import { Link } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Box, MediaArtwork, useMediaQuery } from '@tahti-player/ui';
import type { VisualizerMode } from '@tahti-player/visualizer';

import type { PublicChannel } from '../../api/types';
import {
  isAmbientScene,
  loadChannelVizMode,
  saveChannelVizMode,
  type PlayerScene,
} from '../../lib/channelVizPreset';
import { cn } from '../../lib/cn';
import { radioVisualizerRotation } from '../../lib/radioVisualizer';
import { useDominantColor } from '../../lib/useDominantColor';
import { useFadeGhost } from '../../lib/useFadeGhost';
import { ChannelVisualizer } from '../ChannelVisualizer';
import { VisualizerModeMenu } from '../VisualizerModeMenu';
import { CoverAmbience } from '../visuals/CoverAmbience';

export type RadioHeroLiveChannel = { slug: string; name: string };

const COVER_RENDITION_WIDTH = 640;

const PHONE_QUERY = '(max-width: 639px)';

const VIZ_TRIGGER_CLASS =
  'size-10 rounded-full border-0 bg-background/55 text-foreground shadow-none backdrop-blur-md hover:bg-background/80 sm:size-11';

export function RadioVisualizerHero({
  station,
  logoUrl,
  artworkUrl = null,
  liveChannel = null,
  info,
  actions,
  onPlay,
  isPlaying = false,
  playLabel,
  pauseLabel,
  embedded = false,
  compact = false,
}: {
  station: PublicChannel;
  logoUrl: string | null;
  artworkUrl?: string | null;
  liveChannel?: RadioHeroLiveChannel | null;
  info: ReactNode;
  actions: ReactNode;
  onPlay?: () => void;
  isPlaying?: boolean;
  playLabel?: string;
  pauseLabel?: string;
  embedded?: boolean;
  compact?: boolean;
}) {
  const { t } = useTranslation('web');
  const phone = useMediaQuery(PHONE_QUERY);
  const controlsBelow = compact && phone;
  const thumbClass =
    'bg-surface-secondary rounded-xl shadow-lg ring-1 ring-white/15';
  const compactThumbClass =
    'bg-surface-secondary rounded-lg text-2xl sm:rounded-none';
  const expandedSizeClass = embedded
    ? 'size-24 text-3xl sm:size-32 sm:text-4xl'
    : 'size-28 text-3xl sm:size-44 sm:text-5xl';
  const artworkClass = compact ? compactThumbClass : thumbClass;
  const coverKey = artworkUrl || logoUrl || 'station';
  const rotationFallback = radioVisualizerRotation(station.slug, coverKey);
  const [engineMode, setEngineMode] = useState<PlayerScene>(() =>
    loadChannelVizMode(station.slug, rotationFallback),
  );
  useEffect(() => {
    setEngineMode(
      loadChannelVizMode(
        station.slug,
        radioVisualizerRotation(station.slug, coverKey),
      ),
    );
  }, [station.slug, coverKey]);
  const onEngineModeChange = (mode: PlayerScene) => {
    setEngineMode(mode);
    saveChannelVizMode(station.slug, mode);
  };
  const coverSrc = artworkUrl || (liveChannel ? null : logoUrl);
  const ambientCoverSrc = artworkUrl || logoUrl;
  const coverRgb = useDominantColor(ambientCoverSrc);
  const ghostCoverSrc = useFadeGhost(coverSrc, 760);
  const vizMode = isAmbientScene(engineMode) ? null : engineMode;
  const ghostMode = useFadeGhost(vizMode, 760);
  const vizControls = (
    <VisualizerModeMenu
      mode={engineMode}
      onModeChange={onEngineModeChange}
      triggerClassName={VIZ_TRIGGER_CLASS}
      panelClassName="z-[70]"
    />
  );
  const renderCover = () => (
    <MediaArtwork
      size="fill"
      renditionWidth={COVER_RENDITION_WIDTH}
      src={coverSrc}
      alt={liveChannel || artworkUrl ? '' : 'Tahti Radio'}
      seed={liveChannel?.slug}
      fit={liveChannel || artworkUrl ? 'cover' : 'contain'}
      className={cn(artworkClass, !liveChannel && 'font-bold tracking-tight')}
      placeholder={liveChannel ? undefined : 'TR'}
      onPlay={onPlay}
      isPlaying={isPlaying}
      isCurrent
      hideActivePlay
      playLabel={playLabel}
      pauseLabel={pauseLabel}
    />
  );
  const body = (
    <>
      <div className="absolute inset-x-0 top-1/2 h-[340px] -translate-y-1/2 sm:h-[440px]">
        {isAmbientScene(engineMode) ? (
          <CoverAmbience
            coverUrl={ambientCoverSrc}
            rgb={coverRgb}
            variant={engineMode === 'ambient-water' ? 'water' : 'glow'}
            className="absolute inset-0"
            subtleMotion
          />
        ) : (
          <>
            <div
              key={engineMode}
              className="absolute inset-0"
              data-visualizer-mode={engineMode}
            >
              <ChannelVisualizer
                engineMode={engineMode as VisualizerMode}
                artworkUrl={ambientCoverSrc}
                followArtworkColor
                colorSchemeJson={station.colorSchemeJson}
                visualSettingsJson={station.visualSettingsJson}
                showModeButtons={false}
                className="size-full"
              />
            </div>
            {ghostMode ? (
              <div
                key={`ghost-${ghostMode}`}
                aria-hidden
                className="tahti-radio-ghost absolute inset-0"
              >
                <ChannelVisualizer
                  engineMode={ghostMode}
                  artworkUrl={ambientCoverSrc}
                  followArtworkColor
                  colorSchemeJson={station.colorSchemeJson}
                  visualSettingsJson={station.visualSettingsJson}
                  showModeButtons={false}
                  className="size-full"
                />
              </div>
            ) : null}
          </>
        )}
      </div>
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-[rgb(var(--radio-ambient,12_12_16)/0.7)] via-[rgb(var(--radio-ambient,12_12_16)/0.15)] to-transparent"
      />
      <div
        className={cn(
          'relative z-10 flex flex-1 p-4',
          compact
            ? 'items-center gap-3 p-3 max-sm:flex-wrap sm:items-end sm:gap-6 sm:p-4'
            : embedded
              ? 'flex-col justify-end gap-3 sm:p-5'
              : 'flex-col justify-end gap-5 sm:p-6',
        )}
      >
        <div
          className={cn(
            'flex min-w-0',
            compact ? 'contents' : 'items-end gap-4 sm:gap-6',
          )}
        >
          <div
            data-testid="radio-station-logo"
            className={cn(
              'relative shrink-0',
              compact
                ? 'size-24 self-center overflow-hidden rounded-lg shadow-lg ring-1 ring-white/15 sm:-my-4 sm:-ml-4 sm:size-auto sm:w-52 sm:self-stretch sm:rounded-none sm:shadow-none sm:ring-0'
                : cn('self-end', expandedSizeClass),
            )}
          >
            {liveChannel ? (
              <Link
                to="/channel/$slug"
                params={{ slug: liveChannel.slug }}
                aria-label={t('radio.openLiveChannel', {
                  name: liveChannel.name,
                })}
                className="absolute inset-0 block"
              >
                {renderCover()}
              </Link>
            ) : (
              renderCover()
            )}
            {ghostCoverSrc ? (
              <div
                key={`ghost-${ghostCoverSrc}`}
                aria-hidden
                className="tahti-radio-ghost absolute inset-0 z-10"
              >
                <MediaArtwork
                  size="fill"
                  renditionWidth={COVER_RENDITION_WIDTH}
                  src={ghostCoverSrc}
                  alt=""
                  fit={ghostCoverSrc === logoUrl ? 'contain' : 'cover'}
                  className={artworkClass}
                />
              </div>
            ) : null}
          </div>
          <div
            className={cn(
              'flex min-w-0 flex-1 flex-col gap-4',
              compact ? 'sm:pl-2' : 'self-end',
            )}
          >
            {info}
            {compact && !controlsBelow ? (
              <div className="flex flex-wrap items-center gap-2 py-1 sm:gap-3">
                {vizControls}
                {actions}
              </div>
            ) : null}
          </div>
        </div>
        {controlsBelow ? (
          <div
            className="flex basis-full flex-nowrap items-center gap-2"
            data-testid="radio-hero-controls"
          >
            {vizControls}
            {actions}
          </div>
        ) : null}
        {compact ? null : (
          <div
            className="flex items-center gap-4 pt-1 max-sm:flex-nowrap max-sm:gap-2 sm:flex-wrap"
            data-testid="radio-hero-controls"
          >
            {vizControls}
            {actions}
          </div>
        )}
      </div>
    </>
  );

  const shellClass = cn(
    'relative flex flex-col overflow-hidden p-0 transition-[min-height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
    compact
      ? 'min-h-[160px]'
      : embedded
        ? 'min-h-[240px] sm:min-h-[280px]'
        : 'min-h-[340px] sm:min-h-[440px]',
  );

  if (embedded) {
    return (
      <div
        className={shellClass}
        data-testid="radio-visualizer-hero"
        data-compact={compact || undefined}
      >
        {body}
      </div>
    );
  }

  return (
    <Box
      variant="secondary"
      className={cn(shellClass, 'rounded-xl')}
      data-testid="radio-visualizer-hero"
    >
      {body}
    </Box>
  );
}
