import {
  CirclePlayIcon,
  ClockIcon,
  DownloadIcon,
  HeartIcon,
  MessageCircleIcon,
} from 'lucide-react';
import {
  memo,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  MEDIA_ROW_GROUP,
  MediaArtwork,
  TrackProcessing,
  Waveform,
} from '@tahti-player/ui';

import { useWaveformLevel } from '../hooks/useWaveformLevel';
import { cn } from '../lib/cn';
import { dateLocaleTag } from '../lib/locale';
import { formatDuration } from '../lib/playableToTrack';
import { numericDateTime, relativeDate } from '../lib/relativeDate';
import { useDominantColor } from '../lib/useDominantColor';
import { webT } from '../lib/webT';

function ambientStyle(
  rgb: [number, number, number] | null,
): { backgroundImage: string } | undefined {
  if (!rgb) {
    return undefined;
  }
  const [r, g, b] = rgb;
  return {
    backgroundImage: `linear-gradient(90deg, rgba(${r}, ${g}, ${b}, 0.42), rgba(${r}, ${g}, ${b}, 0.12) 45%, transparent 85%)`,
  };
}

export type AmbientTrackRowDensity = 'comfortable' | 'compact' | 'dense';

const DENSITY_MOTION =
  'motion-safe:transition-[padding,gap,width,height,font-size] motion-safe:duration-200 motion-safe:ease-out';

const DENSITY_LAYOUT: Record<
  AmbientTrackRowDensity,
  {
    pad: string;
    gap: string;
    /** Row gap of the phone grid, standing in for `gap` there. */
    phoneGap: string;
    art: string;
    artist: string;
    title: string;
    meta: string;
    bars: number;
    wave: string;
    waveHeight: number;
  }
> = {
  comfortable: {
    pad: 'gap-3 p-3 sm:gap-4 sm:p-4',
    gap: 'gap-2',
    phoneGap: 'max-md:gap-y-2',
    art: 'size-36 sm:size-48 lg:size-60',
    artist: 'text-sm',
    title: 'text-lg sm:text-xl',
    meta: 'text-sm',
    bars: 160,
    wave: 'h-24',
    waveHeight: 96,
  },
  compact: {
    pad: 'gap-3 p-2.5',
    gap: 'gap-1.5',
    phoneGap: 'max-md:gap-y-1.5',
    art: 'size-28 sm:size-40',
    artist: 'text-xs',
    title: 'text-sm sm:text-base',
    meta: 'text-sm',
    bars: 96,
    wave: 'h-16',
    waveHeight: 64,
  },
  dense: {
    pad: 'gap-3 px-2 py-2',
    gap: 'gap-1',
    phoneGap: 'max-md:gap-y-1',
    art: 'size-24 sm:size-36',
    artist: 'text-xs',
    title: 'text-sm',
    meta: 'text-xs',
    bars: 48,
    wave: 'h-9',
    waveHeight: 36,
  },
};

export type AmbientTrackStats = {
  releaseDate?: string | null;
  likes?: number;
  plays?: number;
  downloads?: number;
  comments?: number;
};

/** `pills`: each stat in its own status pill, as on Studio → Sounds. */
export type AmbientTrackStatsVariant = 'plain' | 'pills';

function StatPart({
  variant,
  stat,
  children,
}: {
  variant: AmbientTrackStatsVariant;
  stat: string;
  children: ReactNode;
}) {
  if (variant === 'pills') {
    return (
      <Badge
        variant="pill"
        color="secondary"
        className="gap-1 font-medium"
        data-testid="ambient-track-stat-pill"
        data-stat={stat}
      >
        {children}
      </Badge>
    );
  }
  return <span className="inline-flex items-center gap-1">{children}</span>;
}

function TrackStats({
  stats,
  className,
  variant = 'plain',
}: {
  stats: AmbientTrackStats;
  className: string;
  variant?: AmbientTrackStatsVariant;
}) {
  const { t } = useTranslation('web');
  const parts: ReactNode[] = [];
  const iconSize = variant === 'pills' ? 12 : 14;
  if (stats.releaseDate) {
    parts.push(
      <StatPart key="date" stat="date" variant={variant}>
        <ClockIcon size={iconSize} aria-hidden />
        <time
          dateTime={stats.releaseDate}
          title={numericDateTime(stats.releaseDate)}
        >
          {relativeDate(stats.releaseDate)}
        </time>
      </StatPart>,
    );
  }
  const counts: Array<
    [
      'likes' | 'plays' | 'downloads' | 'comments',
      number | undefined,
      ReactNode,
    ]
  > = [
    ['likes', stats.likes, <HeartIcon size={iconSize} aria-hidden />],
    ['plays', stats.plays, <CirclePlayIcon size={iconSize} aria-hidden />],
    [
      'downloads',
      stats.downloads,
      <DownloadIcon size={iconSize} aria-hidden />,
    ],
    [
      'comments',
      stats.comments,
      <MessageCircleIcon size={iconSize} aria-hidden />,
    ],
  ];
  for (const [key, value, icon] of counts) {
    if (value != null) {
      parts.push(
        <StatPart key={key} stat={key} variant={variant}>
          {icon}
          <span aria-hidden>{value.toLocaleString(dateLocaleTag())}</span>
          <span className="sr-only">
            {t(`ambientTrackRow.${key}`, { count: value })}
          </span>
        </StatPart>,
      );
    }
  }
  if (parts.length === 0) {
    return null;
  }
  return (
    <div
      className={cn(
        'text-foreground-secondary ml-auto flex flex-wrap items-center tabular-nums',
        variant === 'pills' ? 'gap-1.5' : 'gap-3 max-md:gap-2',
        className,
      )}
      data-testid="ambient-track-stats"
    >
      {parts}
    </div>
  );
}

export type AmbientTrackLike = {
  liked: boolean;
  count: number;
  onToggle: () => void;
  disabled?: boolean;
};

function LikeToggle({
  like,
  title,
}: {
  like: AmbientTrackLike;
  title: string;
}) {
  const { t } = useTranslation('web');
  return (
    <Button
      size="sm"
      variant="text"
      onClick={like.onToggle}
      disabled={like.disabled}
      aria-pressed={like.liked}
      aria-label={t(
        like.liked
          ? 'ambientTrackRow.unlikeTrack'
          : 'ambientTrackRow.likeTrack',
        { title, count: like.count },
      )}
      className="h-8 gap-1.5 px-2 tabular-nums"
    >
      <HeartIcon
        size={16}
        aria-hidden
        className={cn(
          like.liked && 'fill-accent-red-strong text-accent-red-strong',
        )}
      />
      <span aria-hidden>{like.count.toLocaleString(dateLocaleTag())}</span>
    </Button>
  );
}

export type AmbientTrackRowProps = {
  trackId: string;
  title: string;
  headingLevel?: 2 | 3;
  /** When set, replaces the plain title text (e.g. a router Link). */
  titleNode?: ReactNode;
  /** Status / error lines under the title (Studio Sounds). */
  belowTitle?: ReactNode;
  artist: string;
  coverUrl?: string | null;
  durationLabel?: string;
  durationInMeta?: boolean;
  /** Track length; lets the seekbar step 5 s, read out "1:05 of 3:20" and
   * preview hover times. */
  durationSec?: number | null;
  genreLabel?: string;
  /** Position on its album, shown before the title. */
  trackNumber?: number;
  /** Public totals and the release date, shown bottom-right like a
   * hearthis.at row. Each part shows only when present. */
  stats?: AmbientTrackStats;
  /** How the stats look; `pills` puts each in a status pill. */
  statsVariant?: AmbientTrackStatsVariant;
  /** A like toggle with its public count, shown first in the actions row
   * (the count then leaves the stats line). */
  like?: AmbientTrackLike;
  peaks?: number[] | null;
  processing?: boolean;
  /** Playback position, 0–1. */
  progress?: number;
  density?: AmbientTrackRowDensity;
  isPlaying?: boolean;
  /** The playing or paused track: on touch screens only this row shows a
   * play / pause control on its artwork. */
  isCurrent?: boolean;
  onPlay?: () => void;
  /** Shift+click on the artwork's play control queues instead of playing. */
  onQueue?: () => void;
  onSeek?: (fraction: number) => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
  /** Listener-facing extras (like / add / download) — not Studio tooling. */
  actions?: ReactNode;
  /** A status pill (e.g. Processing / Private) shown beside the title. */
  statusBadge?: ReactNode;
  /**
   * Replaces the waveform (e.g. hearthis.at widget while that track is
   * current). Native seek UI stays hidden so the embed is not stacked on top.
   */
  media?: ReactNode;
  className?: string;
  /** Skip canvas sampling (Storybook / offline). */
  ambientRgb?: [number, number, number] | null;
};

function AmbientTrackRowView({
  statusBadge,
  trackId,
  title,
  headingLevel = 3,
  titleNode,
  trackNumber,
  belowTitle,
  artist,
  coverUrl,
  durationLabel,
  durationInMeta = false,
  durationSec,
  genreLabel,
  stats,
  statsVariant = 'plain',
  like,
  peaks,
  processing = false,
  progress = 0,
  density = 'comfortable',
  isPlaying = false,
  isCurrent,
  onPlay,
  onQueue,
  onSeek,
  onContextMenu,
  actions,
  media,
  className,
  ambientRgb,
}: AmbientTrackRowProps) {
  const { t } = useTranslation('web');
  const rowRef = useRef<HTMLElement>(null);
  const waveLevel = useWaveformLevel(isPlaying);
  const TitleHeading = headingLevel === 2 ? 'h2' : 'h3';
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!rowRef.current || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' },
    );
    observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, []);
  const sampled = useDominantColor(ambientRgb === undefined ? coverUrl : null);
  const rgb = ambientRgb === undefined ? sampled : ambientRgb;
  const layout = DENSITY_LAYOUT[density];
  const playable = Boolean(onPlay) && !media && !processing;

  return (
    <article
      ref={rowRef}
      data-testid="ambient-track-row"
      data-density={density}
      onContextMenu={onContextMenu}
      className={cn(
        MEDIA_ROW_GROUP,
        'border-border/40 bg-background-secondary text-foreground flex w-full min-w-0 flex-nowrap items-center rounded-lg border',
        // Phones: the artwork sits beside the title and waveform only; the
        // actions and stats take the full width under both.
        'max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:grid-rows-[auto_1fr] max-md:items-start',
        DENSITY_MOTION,
        layout.pad,
        layout.phoneGap,
        className,
      )}
      style={ambientStyle(rgb)}
    >
      <div
        className={cn(
          'relative shrink-0 self-start overflow-hidden rounded-md max-md:row-span-2',
          DENSITY_MOTION,
          layout.art,
        )}
        data-testid="ambient-track-row-artwork"
      >
        <MediaArtwork
          src={coverUrl ?? undefined}
          seed={trackId}
          size="fill"
          imageReveal={Boolean(coverUrl)}
          isPlaying={isPlaying}
          isCurrent={isCurrent}
          hideActivePlay={density === 'dense'}
          onPlay={playable ? onPlay : undefined}
          onQueue={playable ? onQueue : undefined}
          queueOverlay={false}
          playLabel={webT()('a11yNamed.play', { name: title })}
          pauseLabel={webT()('a11yNamed.pause', { name: title })}
          queueLabel={webT()('a11yNamed.queue', { name: title })}
        />
        {durationLabel && density !== 'dense' && !durationInMeta ? (
          <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded bg-black/65 px-1.5 py-0.5 text-xs text-white tabular-nums">
            {durationLabel}
          </span>
        ) : null}
      </div>
      <div
        className={cn(
          'flex min-w-0 flex-1 flex-col max-md:contents',
          layout.gap,
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <div className="min-w-0 flex-1">
            {artist ? (
              <p
                className={cn(
                  'text-foreground-secondary truncate',
                  layout.artist,
                )}
              >
                {artist}
              </p>
            ) : null}
            <TitleHeading
              className={cn(
                'text-foreground line-clamp-2 font-bold sm:truncate',
                layout.title,
              )}
            >
              {trackNumber != null ? (
                <span
                  className="text-foreground-secondary mr-1.5 font-normal tabular-nums"
                  data-testid="ambient-track-number"
                >
                  {trackNumber}.
                </span>
              ) : null}
              {titleNode ?? title}
            </TitleHeading>
            {statusBadge ? (
              <div className="mt-1 flex flex-wrap gap-1">{statusBadge}</div>
            ) : null}
          </div>
          {genreLabel ||
          (durationLabel && (density === 'dense' || durationInMeta)) ? (
            <div
              className={cn(
                'text-foreground-secondary hidden shrink-0 flex-col items-end gap-1 text-right tabular-nums sm:flex',
                layout.meta,
              )}
            >
              {genreLabel ? (
                <Badge variant="pill" color="secondary">
                  {genreLabel}
                </Badge>
              ) : null}
              {durationLabel && durationInMeta && density !== 'dense' ? (
                <span
                  className="font-mono text-[11px] tracking-wider uppercase"
                  data-testid="ambient-track-meta-duration"
                >
                  {durationLabel}
                </span>
              ) : durationLabel && density === 'dense' ? (
                <span>{durationLabel}</span>
              ) : null}
            </div>
          ) : null}
        </div>
        {processing ? (
          <div className="min-w-0 max-md:self-end">
            <TrackProcessing
              variant="waveform"
              label={t('ambientTrackRowText.processingAudio')}
            />
          </div>
        ) : media ? (
          <div
            className="border-border w-full min-w-0 overflow-hidden rounded-lg border contain-paint"
            data-testid="ambient-track-row-media"
          >
            {media}
          </div>
        ) : (
          <div
            className="w-full min-w-0 max-md:self-end"
            data-track-id={trackId}
          >
            {visible ? (
              <div
                className={cn(
                  'w-full overflow-hidden',
                  DENSITY_MOTION,
                  layout.wave,
                )}
              >
                <Waveform
                  progress={progress}
                  peaks={peaks}
                  durationSec={durationSec ?? 1}
                  onSeek={onSeek}
                  aria-label={t('ambientTrackRowLabels.seekTitle', { title })}
                  aria-valuetext={
                    durationSec
                      ? `${formatDuration(progress * durationSec)} of ${formatDuration(durationSec)}`
                      : undefined
                  }
                  tintRgb={rgb}
                  level={waveLevel}
                  height={layout.waveHeight}
                />
              </div>
            ) : (
              <div className={cn(DENSITY_MOTION, layout.wave)} />
            )}
          </div>
        )}
        {belowTitle ? (
          <div className="w-full min-w-0 max-md:col-span-2">{belowTitle}</div>
        ) : null}
        {actions || stats || like ? (
          <div
            className="flex w-full min-w-0 flex-wrap items-center gap-1.5 max-md:col-span-2"
            data-testid="ambient-track-row-actions"
          >
            {like ? <LikeToggle like={like} title={title} /> : null}
            {actions}
            {stats ? (
              <TrackStats
                stats={like ? { ...stats, likes: undefined } : stats}
                className={layout.meta}
                variant={statsVariant}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

/** Memoized: list owners rebuild only the rows whose props changed (the
 * current row on a progress tick), so long lists don't redraw every second. */
export const AmbientTrackRow = memo(AmbientTrackRowView);
