import { useMemo } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, MediaArtwork, Tooltip, Waveform } from '@tahti-player/ui';

import { useRowPeaks } from '../hooks/useRowPeaks';
import { useWaveformLevel } from '../hooks/useWaveformLevel';
import { cn } from '../lib/cn';
import { commentAuthorAccent } from '../lib/commentMarkers';
import { formatDuration } from '../lib/playableToTrack';
import { useDominantColor } from '../lib/useDominantColor';
import { webT } from '../lib/webT';
import { usePlayerStore } from '../stores/playerStore';

export type PlayerWaveformProps = {
  peaks?: number[] | null;
  durationSec?: number;
  height?: number;
  className?: string;
  trackId?: string;
  /** Timed comments; with a `label` each becomes an avatar bubble that seeks. */
  markers?: Array<{
    fraction: number;
    label?: string;
    count?: number;
    authorUsername?: string;
    authorAvatarUrl?: string | null;
    text?: string;
  }>;
  onSeek?: (fraction: number) => void;
  /** Accessible name, e.g. the track title; defaults to "Waveform". */
  label?: string;
  /** Cover art; played and unplayed bars take colours from it. */
  coverUrl?: string | null;
  tintScheme?: 'auto' | 'dark' | 'light';
};

export function PlayerWaveform({
  peaks,
  durationSec,
  height,
  className,
  trackId,
  markers,
  onSeek,
  label,
  coverUrl,
  tintScheme,
}: PlayerWaveformProps) {
  const tintRgb = useDominantColor(coverUrl);
  const { t } = useTranslation('web');
  const currentId = usePlayerStore((s) => s.currentId);
  const audioElement = usePlayerStore((s) => s.audioElement);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const currentPeaks = usePlayerStore((s) => s.currentPeaks);
  const seekTo = usePlayerStore((s) => s.seekTo);

  const isCurrent = trackId == null || currentId === trackId;
  const totalDuration = durationSec ?? (isCurrent ? duration : 0);
  const ownPeaks =
    (peaks?.length ? peaks : null) ??
    (isCurrent && currentPeaks?.length ? currentPeaks : null);
  const fillId = ownPeaks ? null : (trackId ?? currentId);
  const fillItems = useMemo(
    () => (fillId ? [{ id: fillId, peaks: null }] : []),
    [fillId],
  );
  const filled = useRowPeaks(fillItems);
  const resolvedPeaks = ownPeaks ?? (fillId ? (filled[fillId] ?? null) : null);
  const media = isCurrent ? audioElement : null;
  const level = useWaveformLevel(isCurrent);
  const progress =
    isCurrent && totalDuration > 0 ? currentTime / totalDuration : 0;

  const valueText =
    totalDuration > 0
      ? `${formatDuration(progress * totalDuration)} of ${formatDuration(totalDuration)}`
      : undefined;

  const handleSeek = (fraction: number) => {
    if (isCurrent && !onSeek) {
      if (totalDuration > 0) {
        seekTo(fraction * totalDuration);
      }
      return;
    }
    onSeek?.(fraction);
  };

  return (
    <div className="relative w-full pt-5" data-track-id={trackId}>
      <Waveform
        peaks={resolvedPeaks}
        durationSec={totalDuration}
        media={media}
        progress={progress}
        onSeek={handleSeek}
        height={height}
        tintRgb={tintRgb}
        tintScheme={tintScheme}
        level={level}
        className={className}
        aria-label={
          label
            ? webT()('strings50n.waveformNamed', { label })
            : webT()('strings50n.waveform')
        }
        aria-valuetext={valueText}
      />
      {markers?.map((marker, index) => {
        const left = `${Math.min(100, Math.max(0, marker.fraction)) * 100}%`;
        const accent = marker.authorUsername
          ? commentAuthorAccent(marker.authorUsername)
          : 'var(--color-accent-yellow)';
        const seed = marker.authorUsername ?? `marker-${index}`;
        if (!marker.label) {
          return (
            <span
              key={`marker-${index}`}
              className="pointer-events-none absolute top-0 -translate-x-1/2"
              style={{ left }}
            >
              <span
                className="block size-5 rounded-full border-2 border-white/90 shadow"
                style={{ backgroundColor: accent }}
              />
            </span>
          );
        }
        return (
          <span
            key={`marker-${marker.fraction}-${index}`}
            className="absolute top-0 z-10 -translate-x-1/2"
            style={{ left }}
          >
            <Tooltip content={marker.label} side="top" multiline>
              <Button
                variant="plain"
                size="flexible"
                aria-label={t('playerWaveformLabels.jumpToCommentLabel', {
                  label: marker.label,
                })}
                data-testid="waveform-comment-marker"
                className={cn(
                  'relative size-7 justify-center rounded-full p-0',
                  'ring-2 ring-offset-1 ring-offset-black/40 transition-transform hover:scale-110',
                  'shadow-[0_2px_8px_rgba(0,0,0,0.35)]',
                )}
                style={{ ['--tw-ring-color' as string]: accent }}
                onClick={() => handleSeek(marker.fraction)}
              >
                <MediaArtwork
                  src={marker.authorAvatarUrl ?? undefined}
                  seed={seed}
                  alt=""
                  size="sm"
                  className="size-7 min-w-7 rounded-full"
                />
                {marker.count && marker.count > 1 ? (
                  <span className="bg-background text-foreground absolute -top-1 -right-1 rounded-full px-1 text-[9px] leading-tight font-semibold">
                    {marker.count}
                  </span>
                ) : null}
              </Button>
            </Tooltip>
          </span>
        );
      })}
    </div>
  );
}
