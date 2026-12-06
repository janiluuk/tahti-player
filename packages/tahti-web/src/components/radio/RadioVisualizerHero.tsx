import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Box, MediaArtwork } from '@tahti-player/ui';

import type { PublicChannel } from '../../api/types';
import { cn } from '../../lib/cn';
import { radioVisualizerRotation } from '../../lib/radioVisualizer';
import { useFadeGhost } from '../../lib/useFadeGhost';
import { ChannelVisualizer } from '../ChannelVisualizer';

export type RadioHeroLiveChannel = { slug: string; name: string };

/** One image size for both the compact strip and the expanded cover, so
 * toggling the player never swaps the image for a different file. */
const COVER_RENDITION_WIDTH = 640;

/** Radio's on-air hero: the station visualizer as a large backdrop with one
 * cover (full strip height when compact) (the playing track's cover, else the station logo), what is
 * playing and the station actions laid over it. The scrim takes
 * `--radio-ambient` from the parent widget when set. When `embedded`, skip the outer Box so a
 * parent (RadioPlayerWidget) can own the chrome. */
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
  /** Play / pause lives on the cover as MediaArtwork's hover control. Not
   * passed while something other than the station plays. */
  onPlay?: () => void;
  isPlaying?: boolean;
  playLabel?: string;
  pauseLabel?: string;
  embedded?: boolean;
  /** Short strip with a small logo, for the minimized player widget. */
  compact?: boolean;
}) {
  const { t } = useTranslation('web');
  const thumbClass =
    'bg-surface-secondary rounded-xl shadow-lg ring-1 ring-white/15';
  const compactThumbClass =
    'bg-surface-secondary rounded-lg text-2xl sm:rounded-none';
  const expandedSizeClass = embedded
    ? 'size-24 text-3xl sm:size-32 sm:text-4xl'
    : 'size-28 text-3xl sm:size-44 sm:text-5xl';
  const artworkClass = compact ? compactThumbClass : thumbClass;
  const coverKey = artworkUrl || logoUrl || 'station';
  const mode = radioVisualizerRotation(station.slug, coverKey);
  const coverSrc = artworkUrl || (liveChannel ? null : logoUrl);
  const ghostCoverSrc = useFadeGhost(coverSrc, 760);
  const ghostMode = useFadeGhost(mode, 760);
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
      {/* Fixed at the expanded height and centred, so opening or closing the
          player only moves and clips the canvas. Resizing it would clear the
          WebGL/2D bitmap on every frame of the height transition. A change of
          visualizer fades the old canvas out over the new one. */}
      <div className="absolute inset-x-0 top-1/2 h-[340px] -translate-y-1/2 sm:h-[440px]">
        <div
          key={mode}
          className="absolute inset-0"
          data-visualizer-mode={mode}
        >
          <ChannelVisualizer
            preset={mode}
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
              preset={ghostMode}
              colorSchemeJson={station.colorSchemeJson}
              visualSettingsJson={station.visualSettingsJson}
              showModeButtons={false}
              className="size-full"
            />
          </div>
        ) : null}
      </div>
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-[rgb(var(--radio-ambient,12_12_16)/0.7)] via-[rgb(var(--radio-ambient,12_12_16)/0.15)] to-transparent"
      />
      <div
        className={cn(
          'relative z-10 flex flex-1 p-4',
          compact
            ? 'items-center gap-3 p-3 sm:items-end sm:gap-6 sm:p-4'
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
            {compact ? (
              <div className="flex flex-wrap items-center gap-2 py-1 sm:gap-3">
                {actions}
              </div>
            ) : null}
          </div>
        </div>
        {compact ? null : (
          <div
            className="flex flex-wrap items-center gap-4 pt-1"
            data-testid="radio-hero-controls"
          >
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
