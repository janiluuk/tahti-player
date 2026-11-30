import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Box, MediaArtwork } from '@tahti-player/ui';

import type { PublicChannel } from '../../api/types';
import { cn } from '../../lib/cn';
import { radioVisualizerRotation } from '../../lib/radioVisualizer';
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
  playControl,
  embedded = false,
  compact = false,
}: {
  station: PublicChannel;
  logoUrl: string | null;
  artworkUrl?: string | null;
  liveChannel?: RadioHeroLiveChannel | null;
  info: ReactNode;
  actions: ReactNode;
  /** Rendered in the bottom-left corner of the expanded hero; the compact
   * strip leaves it to the parent. */
  playControl?: ReactNode;
  embedded?: boolean;
  /** Short strip with a small logo, for the minimized player widget. */
  compact?: boolean;
}) {
  const { t } = useTranslation('web');
  const thumbClass =
    'bg-surface-secondary rounded-xl shadow-lg ring-1 ring-white/15';
  const compactThumbClass =
    'bg-surface-secondary rounded-lg text-2xl sm:rounded-none';
  const expandedSizeClass =
    'size-28 min-w-28 text-3xl sm:size-44 sm:min-w-44 sm:text-5xl';
  const artworkSize = compact ? 'fill' : 'md';
  const artworkClass = compact
    ? compactThumbClass
    : cn(thumbClass, expandedSizeClass);
  const coverKey = artworkUrl || logoUrl || 'station';
  const mode = radioVisualizerRotation(station.slug, coverKey);
  const body = (
    <>
      {/* Fixed at the expanded height and centred, so opening or closing the
          player only moves and clips the canvas. Resizing it would clear the
          WebGL/2D bitmap on every frame of the height transition. */}
      <div
        key={mode}
        className="tahti-radio-cover-change absolute inset-x-0 top-1/2 h-[340px] -translate-y-1/2 sm:h-[440px]"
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
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-[rgb(var(--radio-ambient,12_12_16)/0.7)] via-[rgb(var(--radio-ambient,12_12_16)/0.15)] to-transparent"
      />
      <div
        className={cn(
          'relative z-10 flex flex-1 p-4',
          compact
            ? 'items-center gap-3 p-3 pr-16 sm:items-end sm:gap-6 sm:p-4 sm:pr-36'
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
            key={coverKey}
            data-testid="radio-station-logo"
            className={cn(
              'tahti-radio-cover-change shrink-0',
              compact
                ? 'relative size-24 self-center overflow-hidden rounded-lg shadow-lg ring-1 ring-white/15 sm:-my-4 sm:-ml-4 sm:size-auto sm:w-52 sm:self-stretch sm:rounded-none sm:shadow-none sm:ring-0'
                : 'self-end',
            )}
          >
            {liveChannel ? (
              <Link
                to="/channel/$slug"
                params={{ slug: liveChannel.slug }}
                aria-label={t('radio.openLiveChannel', {
                  name: liveChannel.name,
                })}
                className={compact ? 'absolute inset-0 block' : 'block'}
              >
                <MediaArtwork
                  size={artworkSize}
                  renditionWidth={COVER_RENDITION_WIDTH}
                  src={artworkUrl}
                  alt=""
                  seed={liveChannel.slug}
                  fit="cover"
                  className={artworkClass}
                />
              </Link>
            ) : (
              <MediaArtwork
                size={artworkSize}
                renditionWidth={COVER_RENDITION_WIDTH}
                src={artworkUrl || logoUrl}
                alt={artworkUrl ? '' : 'Tahti Radio'}
                fit={artworkUrl ? 'cover' : 'contain'}
                className={cn(artworkClass, 'font-bold tracking-tight')}
                placeholder="TR"
              />
            )}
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
            {playControl}
            {actions}
          </div>
        )}
      </div>
    </>
  );

  const shellClass = cn(
    'relative flex flex-col overflow-hidden p-0 transition-[min-height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
    compact ? 'min-h-[160px]' : 'min-h-[340px] sm:min-h-[440px]',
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
