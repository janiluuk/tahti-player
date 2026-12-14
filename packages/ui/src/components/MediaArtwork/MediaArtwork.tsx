import { CassetteTape, Heart, ListPlus, Pause, Play } from 'lucide-react';
import {
  createContext,
  FC,
  ReactNode,
  useContext,
  useEffect,
  useState,
  type MouseEvent,
} from 'react';

import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useShiftHeld } from '../../hooks/useShiftHeld';
import { cn } from '../../utils';
import { Button } from '../Button';
import { ImageReveal } from '../ImageReveal';
import { Loader } from '../Loader';
import { Tooltip } from '../Tooltip';
import { useUiLabels } from '../UiLabels';

export type MediaArtworkAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
};

/** Resolves the default cover for artwork with no image (or one that fails
 * to load) from a stable seed. Without a provider the cassette placeholder
 * shows instead. */
export type MediaArtworkDefaultSrc = (seed: string) => string;

const MediaArtworkDefaultContext = createContext<MediaArtworkDefaultSrc | null>(
  null,
);

export const MediaArtworkDefaultProvider = MediaArtworkDefaultContext.Provider;

export type MediaArtworkLoading = 'eager' | 'lazy';

const MediaArtworkLoadingContext = createContext<MediaArtworkLoading>('lazy');

/** Image loading for artwork under it. Card rails and grids use `eager`, so
 * every card in a row fetches its cover at once instead of waiting to scroll
 * into view; long vertical lists keep the `lazy` default. */
export const MediaArtworkLoadingProvider = MediaArtworkLoadingContext.Provider;

/** The image loading mode from the nearest `MediaArtworkLoadingProvider`. */
export function useMediaArtworkLoading(): MediaArtworkLoading {
  return useContext(MediaArtworkLoadingContext);
}

export type MediaArtworkRenditionWidth = 256 | 384 | 640 | 1280;

/** Maps an image URL to a server-made smaller copy, or null when the URL has
 * none (another host, a presigned link). A copy that fails to load falls back
 * to the original URL; a 384 copy tries the 640 one first, since images stored
 * before 384 existed lack it until the server backfill reaches them. */
export type MediaArtworkRenditionSrc = (
  src: string,
  width: MediaArtworkRenditionWidth,
) => string | null;

const MediaArtworkRenditionContext =
  createContext<MediaArtworkRenditionSrc | null>(null);

export const MediaArtworkRenditionProvider =
  MediaArtworkRenditionContext.Provider;

/** Treated as the original's width in a `srcSet`: wider than every copy, so
 * a viewport that needs more than 1280 px gets the original. */
const ORIGINAL_SRCSET_WIDTH = 4096;

/** `srcSet` offering the 640 and 1280 px copies and the original, or null
 * when `renditionFor` has no copies for `src`. */
export function renditionSrcSet(
  src: string,
  renditionFor: MediaArtworkRenditionSrc,
): string | null {
  const w640 = renditionFor(src, 640);
  const w1280 = renditionFor(src, 1280);
  if (!w640 || !w1280) {
    return null;
  }
  return `${w640} 640w, ${w1280} 1280w, ${src} ${ORIGINAL_SRCSET_WIDTH}w`;
}

/** The rendition mapper from the nearest `MediaArtworkRenditionProvider`. */
export function useMediaArtworkRendition(): MediaArtworkRenditionSrc | null {
  return useContext(MediaArtworkRenditionContext);
}

/** The default artwork URL `MediaArtwork` would show for `seed`, or null
 * without a provider. For effects built from the artwork, e.g. a glow. */
export function useMediaArtworkDefaultSrc(seed: string): string | null {
  const defaultSrcFor = useContext(MediaArtworkDefaultContext);
  return defaultSrcFor ? defaultSrcFor(seed) : null;
}

export type MediaArtworkProps = {
  src?: string | null;
  alt?: string;
  /** Stable id (track id, slug, username) that picks the default cover when
   * `src` is missing; falls back to `alt`. */
  seed?: string;
  /** Still first frame of an animated `src` (GIF). Shown at rest, swapped
   * for `src` while the artwork is hovered or focused, and kept when the
   * viewer prefers reduced motion. */
  posterSrc?: string | null;
  /** Plays the animated `src` regardless of hover, e.g. while a control
   * wrapping the artwork has keyboard focus. */
  animate?: boolean;
  /** Visual size preset — `fill` stretches to parent (card cover). `thumb`
   * is the standard inline track-row thumbnail (a step up from `sm`). */
  size?: 'sm' | 'thumb' | 'md' | 'lg' | 'fill';
  /** Server-made 640 px copy of `src` for links the rendition provider cannot
   * map (a presigned URL). Used for sizes up to 640; falls back to `src`. */
  thumbSrc?: string | null;
  /** Width of the server copy to load under a `MediaArtworkRenditionProvider`.
   * Defaults by `size` (640 for `fill`; `Card` tiles ask for 384); pass 1280
   * for hero-sized artwork or `original` for the uploaded file. */
  renditionWidth?: MediaArtworkRenditionWidth | 'original';
  /** `contain` letterboxes the image (station logos, previews that must not
   * be cropped); the default `cover` fills and crops. */
  fit?: 'cover' | 'contain';
  className?: string;
  imageReveal?: boolean;
  placeholder?: ReactNode;
  loadingPlaceholder?: ReactNode;
  /** CSS `background` for the no-image state, e.g. an artist's avatar
   * theme (`#22D3EE` or a `linear-gradient(...)`). */
  fallbackBackground?: string | null;
  /** Centered circular play control. Shift+click queues instead when
   * `onQueue` is set (same shortcut on every MediaArtwork play control). */
  onPlay?: () => void;
  playLabel?: string;
  pauseLabel?: string;
  isPlaying?: boolean;
  /** The playing or paused item. On touch screens only the current item
   * shows its play / pause control; idle items stay clean and a tap on the
   * artwork still plays them. Defaults to `isPlaying || isLoading`. */
  isCurrent?: boolean;
  /** Keeps the pause control hover-only while playing, for list thumbnails
   * where a resting control would cover the artwork. The row shows which
   * track is current. */
  hideActivePlay?: boolean;
  /** Shows a spinner on the play control while the stream buffers. */
  isLoading?: boolean;
  playDisabled?: boolean;
  /** Convenience queue action (top-right overlay). Also used by Shift+play. */
  onQueue?: () => void;
  queueLabel?: string;
  queueDisabled?: boolean;
  queueActive?: boolean;
  /** Set false where the row already has its own queue button: `onQueue`
   * then only powers Shift+click on the play control. */
  queueOverlay?: boolean;
  /** Convenience favorite action (top-right overlay). */
  onFavorite?: () => void;
  favorited?: boolean;
  favoriteLabel?: string;
  unfavoriteLabel?: string;
  /** Extra overlay actions (after queue / favorite). */
  actions?: MediaArtworkAction[];
  /** Click on bare artwork (ignored when clicking overlay controls). */
  onArtworkClick?: () => void;
};

const sizeClass = {
  sm: 'size-10 min-w-10',
  thumb: 'size-12 min-w-12',
  md: 'size-16 min-w-16',
  lg: 'size-42 min-w-42',
  fill: 'absolute inset-0 size-full',
} as const;

const defaultRenditionWidth = {
  sm: 256,
  thumb: 256,
  md: 256,
  lg: 640,
  fill: 640,
} as const satisfies Record<string, MediaArtworkRenditionWidth>;

const playIconSize = {
  sm: 14,
  thumb: 16,
  md: 18,
  lg: 22,
  fill: 22,
} as const;

const overlayIconSize = {
  sm: 12,
  thumb: 13,
  md: 14,
  lg: 16,
  fill: 16,
} as const;

/** Opts a row or card into revealing its MediaArtwork controls while the
 * pointer is anywhere on it, not only over the artwork. Named, so an outer
 * unnamed `group` (a page section, a block frame) never reveals every row. */
export const MEDIA_ROW_GROUP = 'group/media-row';

/** Hover / focus show overlays; always visible on coarse pointers (touch). */
const overlayReveal =
  'opacity-100 transition-opacity [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media-row:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media-row:opacity-100';

/** Hover / focus show the control; hidden at rest on touch too, so a list
 * of idle items is not a column of play buttons. Keyboard focus shows it. */
const idleReveal =
  'opacity-0 transition-opacity focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media-row:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media-row:opacity-100';

const hoverDim =
  'bg-black/0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media:bg-black/45 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media:bg-black/45 [@media(hover:hover)_and_(pointer:fine)]:group-hover/media-row:bg-black/45 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within/media-row:bg-black/45';

export const MediaArtwork: FC<MediaArtworkProps> = ({
  src,
  alt,
  seed,
  posterSrc,
  thumbSrc,
  animate = false,
  size = 'fill',
  renditionWidth,
  fit = 'cover',
  className,
  imageReveal = true,
  loadingPlaceholder,
  placeholder,
  fallbackBackground,
  onPlay,
  playLabel: playLabelProp,
  pauseLabel: pauseLabelProp,
  isPlaying = false,
  isCurrent: isCurrentProp,
  hideActivePlay = false,
  isLoading = false,
  playDisabled,
  onQueue,
  queueLabel = 'Add to queue',
  queueDisabled,
  queueActive = false,
  queueOverlay = true,
  onFavorite,
  favorited = false,
  favoriteLabel = 'Favorite',
  unfavoriteLabel = 'Remove favorite',
  actions = [],
  onArtworkClick,
}) => {
  const labels = useUiLabels();
  const playLabel = playLabelProp ?? labels.play;
  const pauseLabel = pauseLabelProp ?? labels.pause;
  const reducedMotion = usePrefersReducedMotion();
  const shiftHeld = useShiftHeld();
  const [animating, setAnimating] = useState(false);
  const defaultSrcFor = useContext(MediaArtworkDefaultContext);
  const renditionFor = useContext(MediaArtworkRenditionContext);
  const loading = useContext(MediaArtworkLoadingContext);
  const [failedSrcs, setFailedSrcs] = useState<readonly string[]>([]);
  useEffect(() => {
    setFailedSrcs((prev) => (prev.length === 0 ? prev : []));
  }, [src, thumbSrc, posterSrc]);
  useEffect(() => {
    if (failedSrcs.length === 0 || typeof window === 'undefined') {
      return;
    }
    const reset = () => setFailedSrcs([]);
    window.addEventListener('online', reset);
    return () => window.removeEventListener('online', reset);
  }, [failedSrcs.length]);
  const still = posterSrc && src && (reducedMotion || !(animate || animating));
  const ownSrc = (still ? posterSrc : src) || undefined;
  const width = renditionWidth ?? defaultRenditionWidth[size];
  const providedRendition =
    ownSrc && renditionFor && width !== 'original'
      ? renditionFor(ownSrc, width)
      : null;
  const renditionSrc =
    providedRendition ??
    (ownSrc && thumbSrc && !posterSrc && width !== 'original' && width <= 640
      ? thumbSrc
      : null);
  // An explicit placeholder or background is the caller's chosen empty
  // state; otherwise a missing or broken cover shows the default artwork.
  const defaultSrc =
    defaultSrcFor && !placeholder && !fallbackBackground
      ? defaultSrcFor(seed || alt || '')
      : undefined;
  const defaultRenditionSrc =
    defaultSrc && renditionFor && width !== 'original'
      ? renditionFor(defaultSrc, width)
      : null;
  const fallbackRendition = (target: string | undefined) =>
    target && renditionFor && width === 384 ? renditionFor(target, 640) : null;
  const candidates = [
    renditionSrc,
    providedRendition ? fallbackRendition(ownSrc) : null,
    ownSrc,
    defaultRenditionSrc,
    fallbackRendition(defaultSrc),
    defaultSrc,
  ].filter(
    (candidate, index, all): candidate is string =>
      Boolean(candidate) && all.indexOf(candidate) === index,
  );
  const resolvedSrc = candidates.find(
    (candidate) => !failedSrcs.includes(candidate),
  );
  const hasFallback =
    resolvedSrc !== undefined &&
    candidates.indexOf(resolvedSrc) < candidates.length - 1;
  const onImageError = hasFallback
    ? () => setFailedSrcs((failed) => [...failed, resolvedSrc])
    : undefined;
  const motionHandlers = posterSrc
    ? {
        onPointerEnter: () => setAnimating(true),
        onPointerLeave: () => setAnimating(false),
        onFocus: () => setAnimating(true),
        onBlur: () => setAnimating(false),
      }
    : {};
  const iconPx = playIconSize[size];
  const overlayPx = overlayIconSize[size];
  // At small/thumb/md sizes the card reads as crowded with more than a
  // play control on it — only the two biggest presets (grid-card cover and
  // an explicit `fill`) show queue/favorite/extra overlay actions. Smaller
  // sizes still get onArtworkClick/onPlay, just not the secondary row.
  const showSecondaryActions = size === 'lg' || size === 'fill';

  const secondary: MediaArtworkAction[] = !showSecondaryActions
    ? []
    : [
        ...(onQueue && queueOverlay
          ? [
              {
                id: 'queue',
                label: queueLabel,
                icon: <ListPlus size={overlayPx} />,
                onClick: onQueue,
                disabled: queueDisabled,
                active: queueActive,
              } satisfies MediaArtworkAction,
            ]
          : []),
        ...(onFavorite
          ? [
              {
                id: 'favorite',
                label: favorited ? unfavoriteLabel : favoriteLabel,
                icon: (
                  <Heart
                    size={overlayPx}
                    className={
                      favorited
                        ? 'text-accent-red-strong fill-current'
                        : undefined
                    }
                  />
                ),
                onClick: onFavorite,
                active: favorited,
              } satisfies MediaArtworkAction,
            ]
          : []),
        ...actions,
      ];

  const stop = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handlePlayClick = (e: MouseEvent) => {
    stop(e);
    if (e.shiftKey && onQueue && !queueDisabled) {
      onQueue();
      return;
    }
    onPlay?.();
  };

  const hasPlay = Boolean(onPlay);
  const isCurrent = isCurrentProp ?? (isPlaying || isLoading);
  const playReveal =
    (isPlaying && !hideActivePlay) || isLoading
      ? 'opacity-100'
      : isCurrent
        ? overlayReveal
        : idleReveal;
  const hasSecondary = secondary.length > 0;
  const interactive = hasPlay || hasSecondary || Boolean(onArtworkClick);
  const queueOnShift = Boolean(onQueue) && !queueDisabled && !isPlaying;
  const showQueueIcon = queueOnShift && shiftHeld;
  const playTooltip = isLoading
    ? labels.loading
    : isPlaying
      ? pauseLabel
      : showQueueIcon
        ? queueLabel
        : onQueue
          ? labels.playOrShiftQueue(playLabel)
          : playLabel;

  const playIcon = isLoading ? (
    <Loader shape="circle" size={iconPx} data-testid="media-artwork-loading" />
  ) : isPlaying ? (
    <Pause size={iconPx} className="fill-current" />
  ) : showQueueIcon ? (
    <ListPlus size={iconPx} />
  ) : (
    <Play size={iconPx} className="translate-x-px fill-current" />
  );

  return (
    <div
      data-testid="media-artwork"
      {...motionHandlers}
      className={cn(
        'group/media relative overflow-hidden',
        sizeClass[size],
        interactive && 'cursor-pointer',
        className,
      )}
      onClick={
        onArtworkClick
          ? (e) => {
              // Ignore if a child control handled it
              if ((e.target as HTMLElement).closest('button')) {
                return;
              }
              onArtworkClick();
            }
          : undefined
      }
    >
      {resolvedSrc ? (
        // ImageReveal would replay its fade-in on every poster/GIF swap.
        imageReveal && size !== 'sm' && !posterSrc ? (
          <ImageReveal
            // ImageReveal keeps its error state per mount; a new src after a
            // failed load must start fresh.
            key={resolvedSrc}
            enabled
            src={resolvedSrc}
            alt={alt ?? ''}
            loading={loading}
            onError={onImageError}
            className="absolute inset-0"
            imgClassName={cn(
              'h-full w-full',
              fit === 'contain' ? 'object-contain' : 'object-cover',
            )}
            placeholder={
              loadingPlaceholder ??
              placeholder ?? (
                <CassetteTape
                  size={48}
                  absoluteStrokeWidth
                  className="opacity-20"
                />
              )
            }
          />
        ) : (
          <img
            src={resolvedSrc}
            alt={alt ?? ''}
            loading={loading}
            decoding="async"
            onError={onImageError}
            className={cn(
              'absolute inset-0 h-full w-full',
              fit === 'contain' ? 'object-contain' : 'object-cover',
            )}
          />
        )
      ) : (
        <div
          data-testid="media-artwork-fallback"
          className={cn(
            'absolute inset-0 flex items-center justify-center',
            !fallbackBackground && 'bg-background-secondary',
          )}
          style={
            fallbackBackground ? { background: fallbackBackground } : undefined
          }
        >
          {placeholder ?? (
            <CassetteTape
              size={size === 'sm' ? 20 : 48}
              absoluteStrokeWidth
              className="text-foreground opacity-20"
            />
          )}
        </div>
      )}

      {(hasPlay || hasSecondary) && (
        <div
          className={cn(
            'pointer-events-none absolute inset-0',
            isPlaying
              ? // Keep the dim visible while playing so the persistent
                // pause control reads clearly without needing hover.
                'bg-black/35'
              : [
                  hoverDim,
                  // On touch only the current item keeps a resting dim
                  // behind its visible control.
                  isCurrent && '[@media(hover:none)]:bg-black/35',
                ],
          )}
          aria-hidden
        />
      )}

      {/* Small (row-context) artwork: play + queue/favorite sit together,
          centered, so the queue action reads as "next to play" rather than
          pinned to a far corner like on the larger grid-card sizes below. */}
      {size === 'sm' ? (
        (hasPlay || hasSecondary) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-0.5">
            {hasPlay && (
              <Tooltip content={playTooltip} side="top">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="text"
                  disabled={playDisabled}
                  aria-label={playTooltip}
                  aria-pressed={isPlaying || undefined}
                  aria-busy={isLoading || undefined}
                  data-testid="media-artwork-play"
                  data-current={isCurrent || undefined}
                  className={cn(
                    'pointer-events-auto size-6 rounded-full text-white active:scale-[0.96] motion-reduce:active:scale-100',
                    playReveal,
                  )}
                  onClick={handlePlayClick}
                >
                  {playIcon}
                </Button>
              </Tooltip>
            )}
            {secondary.map((action) => (
              <Tooltip key={action.id} content={action.label} side="top">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  disabled={action.disabled}
                  aria-label={action.label}
                  aria-pressed={action.active}
                  data-testid={`media-artwork-${action.id}`}
                  className={cn(
                    'pointer-events-auto size-4 rounded-full bg-black/55 text-white shadow-sm backdrop-blur-sm',
                    overlayReveal,
                    action.active && 'bg-primary text-primary-foreground',
                  )}
                  onClick={(e) => {
                    stop(e);
                    action.onClick();
                  }}
                >
                  {action.icon}
                </Button>
              </Tooltip>
            ))}
          </div>
        )
      ) : (
        <>
          {hasPlay && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Tooltip content={playTooltip} side="top">
                <Button
                  type="button"
                  size="icon-sm"
                  variant={size === 'thumb' ? 'text' : 'default'}
                  disabled={playDisabled}
                  aria-label={playTooltip}
                  aria-pressed={isPlaying || undefined}
                  aria-busy={isLoading || undefined}
                  data-testid="media-artwork-play"
                  data-current={isCurrent || undefined}
                  className={cn(
                    'pointer-events-auto rounded-full active:scale-[0.96] motion-reduce:active:scale-100',
                    playReveal,
                    size === 'thumb'
                      ? 'text-white'
                      : ['shadow-md', size === 'md' ? 'size-9' : 'size-11'],
                  )}
                  onClick={handlePlayClick}
                >
                  {playIcon}
                </Button>
              </Tooltip>
            </div>
          )}

          {hasSecondary && (
            <div
              className={cn(
                'pointer-events-none absolute top-1 right-1 z-[1] flex flex-col gap-0.5',
                overlayReveal,
              )}
            >
              {secondary.map((action) => (
                <Tooltip key={action.id} content={action.label} side="top">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="secondary"
                    disabled={action.disabled}
                    aria-label={action.label}
                    aria-pressed={action.active}
                    data-testid={`media-artwork-${action.id}`}
                    className="pointer-events-auto size-9 rounded-full bg-black/55 text-white shadow-sm backdrop-blur-sm md:size-7"
                    onClick={(e) => {
                      stop(e);
                      action.onClick();
                    }}
                  >
                    {action.icon}
                  </Button>
                </Tooltip>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
