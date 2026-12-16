import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  MaximizeIcon,
  MinimizeIcon,
  MoreHorizontalIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { formatArtistNames } from '@tahti-player/model';
import {
  BackButton,
  Button,
  cn,
  MediaArtwork,
  PlayerBar,
  Tooltip,
  useMediaArtworkDefaultSrc,
} from '@tahti-player/ui';

import { useHorizontalSwipe } from '../hooks/useHorizontalSwipe';
import { useIsMobile } from '../hooks/useIsMobile';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { usePlayerStationNowPlaying } from '../hooks/useStationNowPlaying';
import { useTrackLikes } from '../hooks/useTrackLikes';
import {
  isAmbientScene,
  loadChannelVizMode,
  saveChannelVizMode,
  type PlayerScene,
} from '../lib/channelVizPreset';
import { soundIdFromPlayableId } from '../lib/soundId';
import { useDominantColor } from '../lib/useDominantColor';
import { webT } from '../lib/webT';
import { useLayoutStore } from '../stores/layoutStore';
import {
  usePlaybackPrefsStore,
  type FullPlayerTitleTransition,
} from '../stores/playbackPrefsStore';
import { playableFromQueueItem, usePlayerStore } from '../stores/playerStore';
import { ChannelVisualizer } from './ChannelVisualizer';
import { useHearthisEmbedClaimed } from './HearthisEmbedHost';
import { NowPlayingActionSheet } from './NowPlayingActionSheet';
import { OverflowPingPongText } from './OverflowPingPongText';
import { ConnectedSeekBar, PlayerLiveIndicator } from './PlayerSeekBar';
import { EmbedSlot } from './PlayingEmbedDock';
import { VisualizerModeMenu } from './VisualizerModeMenu';
import { CoverAmbience } from './visuals/CoverAmbience';

const ANIMATION_MS = 280;

export type { FullPlayerTitleTransition };

/** Matches the back button: a light frosted circle that reads on any
 * artwork or visualizer behind it. */
const TOP_BUTTON_CLASS =
  'rounded-full border-0 bg-background/55 text-foreground shadow-none backdrop-blur-md hover:bg-background/80';

/** Same frosted chip for the elapsed / remaining times, at the player bar's
 * text size, so they stay readable over a bright visualizer frame. */
const SEEK_LABEL_CHIP =
  'bg-background/55 text-foreground rounded-full px-2 py-1 text-center text-xs backdrop-blur-md';

/** Title block over the visualizer: theme background vs theme foreground so
 * the pair always contrasts, opaque enough that busy viz frames cannot wash
 * the type out. */
const TITLE_OVERLAY =
  'relative z-20 max-w-lg rounded-2xl bg-background/92 px-6 py-4 text-center shadow-[0_12px_48px_rgba(0,0,0,0.55)] ring-2 ring-foreground/25 backdrop-blur-sm';

/** Pull a show / programme name apart from a track title when the station
 * string uses the usual "Show — Track" or "Show · Host — Track" separators. */
export function splitShowAndTrack(raw: string): {
  show: string | null;
  track: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { show: null, track: trimmed };
  }
  const emDash = trimmed.split(/\s+[—–]\s+/);
  if (emDash.length >= 2) {
    return {
      show: emDash[0]!.trim() || null,
      track: emDash.slice(1).join(' — ').trim(),
    };
  }
  return { show: null, track: trimmed };
}

/** Phones keep Add to playlist in the overflow sheet only, so the slot
 * under the title holds the like toggle instead. */
function LoveButton({
  title,
  liked,
  onToggle,
}: {
  title: string;
  liked: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation('web');
  const label = liked
    ? t('actions.unlikeItem', { title })
    : t('actions.likeItem', { title });
  return (
    <Tooltip content={label} side="top">
      <Button
        size="icon"
        variant="secondary"
        className="size-11 rounded-full"
        aria-label={label}
        aria-pressed={liked}
        onClick={onToggle}
        data-testid="full-screen-player-love"
      >
        <HeartIcon
          size={20}
          aria-hidden
          className={liked ? 'fill-accent-red text-accent-red' : undefined}
        />
      </Button>
    </Tooltip>
  );
}

/** Full-viewport now-playing overlay — expand button in the player bar
 * opens it, X or Escape closes it back to the compact bar. Backdrop tint
 * follows the current track's cover art (sampled via useDominantColor)
 * since there's no per-track/channel colour override wired up for
 * arbitrary queue items yet — see the commit note for why that's
 * deliberately out of scope here.
 *
 * Browser “complete” fullscreen (`document.fullscreenElement`) is driving
 * mode: bigger art and transport, edge prev/next taps, secondary chrome
 * hidden. Touch swipe left/right always changes track while this overlay
 * is open. */
export function FullScreenPlayer({
  titleTransition,
}: {
  titleTransition?: FullPlayerTitleTransition;
}) {
  const savedTitleTransition = usePlaybackPrefsStore(
    (state) => state.fullPlayerTitleTransition,
  );
  const resolvedTitleTransition = titleTransition ?? savedTitleTransition;
  const { t } = useTranslation('web');
  const isMobile = useIsMobile();
  const open = useLayoutStore((s) => s.fullScreenPlayerOpen);
  const setOpen = useLayoutStore((s) => s.setFullScreenPlayerOpen);
  const queue = usePlayerStore((s) => s.queue);
  const currentId = usePlayerStore((s) => s.currentId);
  const status = usePlayerStore((s) => s.status);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const isLive = usePlayerStore((s) => s.isLive);
  const isRealLive = usePlayerStore((s) => s.isRealLive);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const setStatus = usePlayerStore((s) => s.setStatus);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const keepScreenOn = usePlaybackPrefsStore((s) => s.keepScreenOn);
  const { canLike, isLiked, toggleLike } = useTrackLikes();

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [screenFilled, setScreenFilled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const canFillScreen =
    typeof document !== 'undefined' && document.fullscreenEnabled;
  const driving = screenFilled;

  useEffect(() => {
    const onChange = () => setScreenFilled(Boolean(document.fullscreenElement));
    onChange();
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleScreenFilled = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    void document.documentElement.requestFullscreen().catch(() => undefined);
  };

  useEffect(() => {
    if (open) {
      setMounted(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    setMenuOpen(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    const t = setTimeout(() => setMounted(false), ANIMATION_MS);
    return () => clearTimeout(t);
  }, [open]);

  const close = () => {
    setOpen(false);
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') {
        return;
      }
      const target = e.target as Node | null;
      if (target === document.body || rootRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, setOpen]);

  const current = queue.find((q) => q.id === currentId);
  const playable = current ? playableFromQueueItem(current) : null;
  const coverUrl = playable?.coverUrl ?? current?.track.artwork?.items[0]?.url;
  const stationNowPlaying = usePlayerStationNowPlaying(playable);
  const title =
    stationNowPlaying?.title ?? playable?.title ?? t('player.nothingPlaying');
  const artist =
    stationNowPlaying?.artist ??
    playable?.artist ??
    (current ? formatArtistNames(current.track.artists) : '');
  const artworkSeed = currentId ?? title;
  const defaultCoverUrl = useMediaArtworkDefaultSrc(artworkSeed);
  const displayedCoverUrl = coverUrl ?? defaultCoverUrl;
  const { show: parsedShow, track: parsedTrack } = splitShowAndTrack(title);
  /** Station / channel label — kept on its own line above the track so the
   * two never compete in one heading. */
  const showName = stationNowPlaying
    ? stationNowPlaying.artist || parsedShow
    : isLive
      ? artist || parsedShow
      : parsedShow;
  const trackName = parsedTrack || title;
  /** Under the track: programme name (when split from a station title) or
   * the artist, skipping anything already shown as the show line. */
  const artistLine = (() => {
    if (
      stationNowPlaying &&
      parsedShow &&
      parsedShow.trim() !== trackName.trim()
    ) {
      return parsedShow;
    }
    if (showName && artist && artist.trim() === showName.trim()) {
      return '';
    }
    return artist;
  })();
  const soundId = soundIdFromPlayableId(playable?.id ?? currentId);
  const channelKey =
    playable?.channelSlug?.trim() || soundId || currentId || 'default';
  const [engineMode, setEngineMode] = useState<PlayerScene>(() =>
    loadChannelVizMode(channelKey),
  );
  useEffect(() => {
    setEngineMode(loadChannelVizMode(channelKey));
  }, [channelKey]);
  const onEngineModeChange = useMemo(
    () => (mode: PlayerScene) => {
      setEngineMode(mode);
      saveChannelVizMode(channelKey, mode);
    },
    [channelKey],
  );
  const isPlaying = status === 'playing' || status === 'loading';
  useScreenWakeLock(open && (keepScreenOn || driving) && isPlaying);
  const isLoading = status === 'loading';
  const embed = playable?.embed;
  const embedHostedElsewhere = useHearthisEmbedClaimed();

  const rgb = useDominantColor(displayedCoverUrl);
  const swipe = useHorizontalSwipe({
    onPrev: previous,
    onNext: next,
    threshold: driving ? 40 : 60,
  });

  if (!mounted) {
    return null;
  }

  const bgStyle = rgb
    ? {
        backgroundColor: 'var(--background)',
        backgroundImage: `radial-gradient(circle at 50% 20%, rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.18), transparent 70%)`,
      }
    : undefined;

  const dialogLabel = driving
    ? t('player.nowPlayingDriving')
    : t('player.nowPlayingFullScreen');

  return (
    <div
      ref={rootRef}
      className={cn(
        'bg-background fixed inset-0 z-[60] flex flex-col overflow-hidden transition-all',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
      )}
      style={{ ...bgStyle, transitionDuration: `${ANIMATION_MS}ms` }}
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      data-driving={driving || undefined}
      data-testid="full-screen-player"
    >
      {embed ? null : (
        <div className="bg-background/35 absolute inset-0">
          {isAmbientScene(engineMode) ? (
            <CoverAmbience
              coverUrl={displayedCoverUrl}
              rgb={rgb}
              variant={engineMode === 'ambient-water' ? 'water' : 'glow'}
              subtleMotion
            />
          ) : (
            <ChannelVisualizer
              fullQuality
              className="h-full w-full"
              artworkUrl={displayedCoverUrl}
              followArtworkColor
              engineMode={engineMode}
              showModeButtons={false}
            />
          )}
        </div>
      )}

      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        <Tooltip content={t('player.backToPlayer')} side="right">
          <BackButton
            onClick={close}
            aria-label={t('player.minimize')}
            className={driving ? 'size-14' : undefined}
          />
        </Tooltip>
        <div className="flex items-start gap-2">
          {!driving && !embed ? (
            <VisualizerModeMenu
              mode={engineMode}
              onModeChange={onEngineModeChange}
              triggerClassName={cn(TOP_BUTTON_CLASS, 'size-12')}
              panelClassName="z-[70]"
            />
          ) : null}
          {canFillScreen ? (
            <Tooltip
              content={
                screenFilled
                  ? t('player.exitFullScreen')
                  : t('player.enterDrivingMode')
              }
              side="left"
            >
              <Button
                size="icon"
                variant="text"
                onClick={toggleScreenFilled}
                aria-label={
                  screenFilled
                    ? t('player.exitFullScreen')
                    : t('player.enterDrivingMode')
                }
                aria-pressed={screenFilled}
                className={cn(
                  TOP_BUTTON_CLASS,
                  driving ? 'size-14' : 'size-12',
                )}
              >
                {screenFilled ? (
                  <MinimizeIcon size={driving ? 28 : 22} aria-hidden />
                ) : (
                  <MaximizeIcon size={22} aria-hidden />
                )}
              </Button>
            </Tooltip>
          ) : null}
          {playable && !driving ? (
            <Tooltip
              content={t('player.moreOptionsFor', { title })}
              side="left"
            >
              <Button
                size="icon"
                variant="text"
                onClick={() => setMenuOpen(true)}
                aria-label={t('player.moreOptionsFor', { title })}
                aria-haspopup="dialog"
                className={cn(TOP_BUTTON_CLASS, 'size-12')}
              >
                <MoreHorizontalIcon size={22} aria-hidden />
              </Button>
            </Tooltip>
          ) : null}
        </div>
      </div>

      <div
        role="group"
        aria-label={t('player.swipeTracks')}
        aria-keyshortcuts="ArrowLeft ArrowRight"
        tabIndex={0}
        className="tahti-hide-scrollbar relative z-10 flex min-h-0 flex-1 touch-pan-y flex-col items-center justify-center-safe gap-4 overflow-y-auto px-6 pt-[calc(4.5rem+env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] outline-none"
        data-testid="full-screen-player-stage"
        {...swipe}
      >
        {driving ? (
          <>
            <Button
              variant="plain"
              size="flexible"
              data-testid="driving-prev"
              className="absolute inset-y-16 left-0 z-10 w-[22%] max-w-40 rounded-none bg-transparent active:scale-100"
              aria-label={t('player.previous')}
              onClick={previous}
            />
            <Button
              variant="plain"
              size="flexible"
              data-testid="driving-next"
              className="absolute inset-y-16 right-0 z-10 w-[22%] max-w-40 rounded-none bg-transparent active:scale-100"
              aria-label={t('player.next')}
              onClick={next}
            />
            <div
              className="pointer-events-none absolute inset-y-1/3 left-2 flex items-center opacity-40"
              aria-hidden
            >
              <ChevronLeftIcon size={40} />
            </div>
            <div
              className="pointer-events-none absolute inset-y-1/3 right-2 flex items-center opacity-40"
              aria-hidden
            >
              <ChevronRightIcon size={40} />
            </div>
          </>
        ) : null}

        {embed ? (
          embedHostedElsewhere ? null : (
            <EmbedSlot
              id="full-screen"
              priority={30}
              className="flex w-full max-w-2xl flex-col"
              testId="full-screen-player-embed"
            />
          )
        ) : (
          <>
            <div
              className={cn(
                'tahti-full-player-cover-drift bg-background/45 flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-xl border p-3 inset-ring inset-ring-white/10 backdrop-blur-md backdrop-saturate-150',
                driving
                  ? 'w-[min(20rem,48vh)] sm:w-[min(24rem,52vh)]'
                  : 'w-[min(14rem,30vh)] sm:w-[min(18rem,34vh)] md:w-[min(22rem,36vh)]',
                isLive ? 'border-white/20 p-6 sm:p-8' : 'border-border',
              )}
              style={
                rgb
                  ? {
                      boxShadow: `0 24px 90px rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.3)`,
                    }
                  : undefined
              }
              data-cover-glow={rgb ? 'true' : undefined}
              data-testid="full-screen-player-cover-panel"
            >
              <MediaArtwork
                src={coverUrl}
                seed={artworkSeed}
                alt={
                  isLive ? webT()('imageAlts30j.logo', { name: artist }) : ''
                }
                fit={isLive ? 'contain' : 'cover'}
                imageReveal={false}
                className="relative size-full"
              />
            </div>

            <div
              key={`${currentId ?? 'empty'}:${title}`}
              className={cn(
                TITLE_OVERLAY,
                'tahti-full-player-title-change shrink-0',
                driving ? 'px-7 py-5' : 'max-w-md',
              )}
              data-transition={resolvedTitleTransition}
              data-testid="full-screen-player-title"
            >
              {showName ? (
                <OverflowPingPongText
                  className={cn(
                    'font-heading text-foreground mb-1.5 font-bold tracking-[0.14em] uppercase',
                    driving ? 'text-sm sm:text-base' : 'text-xs sm:text-sm',
                  )}
                >
                  {showName}
                </OverflowPingPongText>
              ) : null}
              <OverflowPingPongText
                as="h1"
                className={cn(
                  'font-heading text-foreground font-extrabold tracking-tight',
                  driving
                    ? 'text-4xl sm:text-5xl'
                    : 'text-2xl sm:text-3xl md:text-4xl',
                )}
                testId="full-screen-player-track-name"
              >
                {trackName}
              </OverflowPingPongText>
              {artistLine ? (
                <OverflowPingPongText
                  className={cn(
                    'font-heading text-foreground mt-2 font-bold',
                    driving ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg',
                  )}
                  testId="full-screen-player-artist-name"
                >
                  {artistLine}
                </OverflowPingPongText>
              ) : null}
              {isMobile && playable && !driving && canLike(playable) ? (
                <div className="mt-3 flex justify-center">
                  <LoveButton
                    title={playable.title}
                    liked={isLiked(playable)}
                    onToggle={() => toggleLike(playable)}
                  />
                </div>
              ) : null}
            </div>
          </>
        )}

        {embed ? null : (
          <div
            className={cn(
              'flex w-full flex-col items-center gap-2',
              driving ? 'max-w-lg gap-4' : 'max-w-md',
            )}
          >
            <p
              role="status"
              className="text-foreground-secondary h-4 text-xs tracking-wide uppercase"
            >
              {isLoading ? t('player.buffering') : ''}
            </p>
            <PlayerBar.Controls
              size="large"
              isPlaying={isPlaying}
              isLoading={isLoading}
              isShuffleActive={!isLive && shuffle}
              repeatMode={
                isLive ? (repeatMode === 'off' ? 'off' : 'all') : repeatMode
              }
              showDiscovery={false}
              showShuffle={!driving}
              showRepeat={!driving}
              labels={{
                shuffleOn: isLive
                  ? t('player.shuffleArchiveOnly')
                  : t('player.shuffleOn'),
                shuffleOff: isLive
                  ? t('player.shuffleArchiveOnly')
                  : t('player.shuffleOff'),
                repeatOff: isLive
                  ? t('player.loopStationsOff')
                  : t('player.repeatOff'),
                repeatAll: isLive
                  ? t('player.loopStations')
                  : t('player.repeatAll'),
                repeatOne: t('player.repeatOne'),
                next: t('player.next'),
                previous: t('player.previous'),
              }}
              onPlayPause={() => {
                if (!playable) {
                  return;
                }
                setStatus(isPlaying ? 'paused' : 'playing');
              }}
              onNext={next}
              onPrevious={previous}
              onShuffleToggle={toggleShuffle}
              onRepeatToggle={cycleRepeat}
            />
            {isLive && status === 'error' ? (
              <div className="text-foreground-secondary text-xs tracking-wide uppercase">
                {t('fullScreenPlayerText.error')}
              </div>
            ) : isRealLive ? (
              <PlayerLiveIndicator />
            ) : isLive ? null : driving ? (
              <div className="text-foreground-secondary w-full text-center text-sm tabular-nums">
                <ConnectedSeekBar labelClassName={SEEK_LABEL_CHIP} />
              </div>
            ) : (
              <div className="w-full">
                <ConnectedSeekBar labelClassName={SEEK_LABEL_CHIP} />
              </div>
            )}
            {!isMobile && !driving && (
              <PlayerBar.Volume
                value={muted ? 0 : Math.round(volume * 100)}
                onValueChange={(v) => setVolume(v / 100)}
              />
            )}
          </div>
        )}
      </div>
      {playable ? (
        <NowPlayingActionSheet
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
          playable={playable}
        />
      ) : null}
    </div>
  );
}
