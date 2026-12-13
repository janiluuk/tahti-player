import type Hls from 'hls.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';
import type { QueueItem } from '@tahti-player/model';

import { postListenEvent } from '../api/client';
import { reportUnplayableSound } from '../api/playback-failure';
import { probeRadioStream } from '../api/radio-sources';
import type { TahtiPlayable } from '../api/types';
import { useCrossfade } from '../hooks/useCrossfade';
import { usePauseFade } from '../hooks/usePauseFade';
import { usePlayerStationNowPlaying } from '../hooks/useStationNowPlaying';
import { ensureAudioCoreBridge } from '../lib/audioCoreBridge';
import {
  canAirPlay,
  canPlayNativeHls,
  isHlsStream,
  loadHls,
  prefersNativeHls,
  prefetchHls,
} from '../lib/hlsLoader';
import { mediaSessionArtwork } from '../lib/mediaSessionArtwork';
import { getNativeLibrary } from '../lib/nativeLibrary';
import { normalizationFor } from '../lib/replayGain';
import { freshSoundStreamUrl, isSignedStorageUrl } from '../lib/signedAudioUrl';
import {
  failureFromHlsError,
  failureFromMediaError,
  MEDIA_ERR_SRC_NOT_SUPPORTED,
  STREAM_START_TIMEOUT_MS,
  streamFailureDescription,
  type StreamFailure,
} from '../lib/streamFailure';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { playableFromQueueItem, usePlayerStore } from '../stores/playerStore';
import { useStationHealthStore } from '../stores/stationHealthStore';

const LISTEN_EVENT_AFTER_SEC = 15;
const REFRESH_COOLDOWN_MS = 60_000;
const STATION_HLS_RECOVERY_ATTEMPTS = 3;
const STATION_HLS_RECOVERY_BASE_MS = 1000;

const streamsWithoutCors = new Set<string>();
const refreshedStreamUrls = new Set<string>();
const refreshedSoundAt = new Map<string, number>();

/** Forgets which stream URLs failed to load with CORS this session. */
export function clearStreamsWithoutCors() {
  streamsWithoutCors.clear();
  refreshedStreamUrls.clear();
  refreshedSoundAt.clear();
}

/**
 * Mounts a hidden <audio> element driven by the player store.
 * Live / radio: HLS via hls.js (or native Safari).
 */
export function AudioEngine() {
  ensureAudioCoreBridge();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const listenReportedRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const normalizationRef = useRef(1);
  const [elementGeneration, setElementGeneration] = useState(0);

  const current = usePlayerStore(selectCurrentItem);
  const restoredPending = usePlayerStore((s) => s.restoredPending);
  const status = usePlayerStore((s) => s.status);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const fadeLevel = usePlayerStore((s) => s.fadeLevel);
  const [pauseFade, setPauseFade] = useState(1);
  const seekTarget = usePlayerStore((s) => s.seekTarget);
  const pendingSeekRef = useRef<{ id: string | null; at: number } | null>(null);
  const reloadNonce = usePlayerStore((s) => s.reloadNonce);
  const setStatus = usePlayerStore((s) => s.setStatus);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const clearSeekTarget = usePlayerStore((s) => s.clearSeekTarget);
  const next = usePlayerStore((s) => s.next);
  const previous = usePlayerStore((s) => s.previous);
  const seekBy = usePlayerStore((s) => s.seekBy);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const retry = usePlayerStore((s) => s.retry);
  const skipSeconds = usePlaybackPrefsStore((s) => s.skipSeconds);
  const setAnalyser = usePlayerStore((s) => s.setAnalyser);
  const setAudioElement = usePlayerStore((s) => s.setAudioElement);
  const normalizationMode = usePlaybackPrefsStore((s) => s.normalization);

  // A media element source is permanent, and the Web Audio spec makes it
  // output silence for a source loaded without CORS. A stream that only
  // plays without CORS therefore needs an element the graph never captured.
  const replaceCapturedElement = useCallback(() => {
    sourceRef.current?.disconnect();
    gainRef.current?.disconnect();
    analyserRef.current?.disconnect();
    sourceRef.current = null;
    gainRef.current = null;
    analyserRef.current = null;
    setAnalyser(null);
    setElementGeneration((generation) => generation + 1);
  }, [setAnalyser]);

  const playable = useMemo(
    () => (current ? playableFromQueueItem(current) : null),
    [current],
  );

  const crossfadeLevel = useCrossfade(
    audioRef,
    playable,
    status,
    elementGeneration,
  );

  useEffect(() => {
    setAudioElement(audioRef.current);
    return () => setAudioElement(null);
  }, [setAudioElement, elementGeneration]);

  const currentIsHls =
    playable != null && !playable.embed && isHlsStream(playable);
  useEffect(() => {
    if (currentIsHls) {
      prefetchHls();
    }
  }, [currentIsHls]);

  // Without a Web Audio graph (AirPlay) normalization can only turn down.
  const applyNormalization = useCallback(() => {
    const factor = normalizationRef.current;
    if (gainRef.current) {
      gainRef.current.gain.value = factor;
    }
    const audio = audioRef.current;
    if (audio) {
      const level = volume * fadeLevel * pauseFade * crossfadeLevel;
      audio.volume = gainRef.current ? level : level * Math.min(factor, 1);
    }
  }, [volume, fadeLevel, pauseFade, crossfadeLevel]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    applyNormalization();
    audio.muted = muted;
    // A channel that started on its own did so without a gesture, which
    // leaves the audio context suspended; unmuting is the gesture.
    if (!muted && audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => undefined);
    }
  }, [applyNormalization, muted, elementGeneration]);

  const applyNormalizationRef = useRef(applyNormalization);
  applyNormalizationRef.current = applyNormalization;

  const localTrackId =
    playable?.sourceProvider === 'local' && playable.id.startsWith('local:')
      ? playable.id.slice('local:'.length)
      : null;
  useEffect(() => {
    normalizationRef.current = 1;
    applyNormalization();
    const analysis = getNativeLibrary()?.analysis;
    if (normalizationMode === 'off' || !localTrackId || !analysis) {
      return;
    }
    let cancelled = false;
    analysis
      .detail(localTrackId)
      .then((detail) => {
        if (!cancelled) {
          normalizationRef.current = normalizationFor(
            normalizationMode,
            detail,
          ).factor;
          applyNormalization();
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [localTrackId, normalizationMode, applyNormalization]);

  // OS-level media controls (lock screen, notification, headset/keyboard
  // media keys) — matches Nuclear desktop's official MediaSession plugin,
  // which had no equivalent here at all before this.
  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    navigator.mediaSession.setActionHandler('play', () => setStatus('playing'));
    navigator.mediaSession.setActionHandler('pause', () => setStatus('paused'));
    navigator.mediaSession.setActionHandler('previoustrack', () => previous());
    navigator.mediaSession.setActionHandler('nexttrack', () => next());
    navigator.mediaSession.setActionHandler('seekforward', (details) =>
      seekBy(details.seekOffset ?? skipSeconds),
    );
    navigator.mediaSession.setActionHandler('seekbackward', (details) =>
      seekBy(-(details.seekOffset ?? skipSeconds)),
    );
    setOptionalAction('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seekTo(details.seekTime);
      }
    });
    setOptionalAction('stop', () => setStatus('paused'));
    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      setOptionalAction('seekto', null);
      setOptionalAction('stop', null);
    };
  }, [setStatus, previous, next, seekBy, seekTo, skipSeconds]);

  const playableId = playable?.id;
  useEffect(() => {
    clearPositionState();
  }, [playableId]);

  useEffect(() => {
    const onOnline = () => {
      if (usePlayerStore.getState().status === 'error') {
        retry();
      }
    };
    const onVisible = () => {
      const audio = audioRef.current;
      if (
        document.visibilityState === 'visible' &&
        audio &&
        audio.paused &&
        !audio.ended &&
        usePlayerStore.getState().status === 'playing'
      ) {
        setStatus('paused');
      }
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [retry, setStatus]);

  const hasPlayable = playable != null;
  const stationNowPlaying = usePlayerStationNowPlaying(playable);
  const metaTitle = stationNowPlaying?.title ?? playable?.title;
  const metaArtist = stationNowPlaying?.artist ?? playable?.artist;
  const metaArtworkJson = useMemo(
    () =>
      JSON.stringify(mediaSessionArtwork(current?.track.artwork?.items ?? [])),
    [current],
  );
  // Keyed on primitives, not the playable object: queue rebuilds (re-play,
  // resolved stream URLs) hand back a new object for the same track, and
  // each MediaMetadata assignment makes the OS refetch artwork.
  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    if (!hasPlayable) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: metaTitle,
      artist: metaArtist,
      artwork: JSON.parse(metaArtworkJson) as MediaImage[],
    });
  }, [hasPlayable, metaTitle, metaArtist, metaArtworkJson]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) {
      return;
    }
    navigator.mediaSession.playbackState =
      status === 'playing'
        ? 'playing'
        : status === 'paused'
          ? 'paused'
          : 'none';
  }, [status]);

  // Shared AnalyserNode for channel WebGL / bar visualizers.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const ensureGraph = () => {
      if (canAirPlay() || audio.crossOrigin !== 'anonymous') {
        return;
      }
      try {
        if (!audioCtxRef.current) {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (!Ctx) {
            return;
          }
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => undefined);
        }
        if (!sourceRef.current) {
          sourceRef.current = ctx.createMediaElementSource(audio);
        }
        if (!analyserRef.current) {
          const gain = ctx.createGain();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.75;
          sourceRef.current.connect(gain);
          gain.connect(analyser);
          analyser.connect(ctx.destination);
          gainRef.current = gain;
          analyserRef.current = analyser;
          setAnalyser(analyser);
          applyNormalizationRef.current();
        }
      } catch {
        // createMediaElementSource can only run once per element — ignore races.
      }
    };
    const onPlay = () => ensureGraph();
    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlay);
    if (!audio.paused) {
      ensureGraph();
    }
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlay);
    };
  }, [setAnalyser, elementGeneration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playable || playable.embed) {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      if (audio && playable?.embed) {
        audio.removeAttribute('src');
        audio.load();
      }
      return;
    }

    // A track restored from the last session stays unloaded until the user
    // presses play (which clears restoredPending) -- no audio on launch.
    if (
      restoredPending === playable.id &&
      usePlayerStore.getState().status === 'paused'
    ) {
      return;
    }

    const url = playable.streamUrl;
    const isHls = isHlsStream(playable);
    const knownWithoutCors = !isHls && streamsWithoutCors.has(url);
    if (knownWithoutCors && sourceRef.current) {
      replaceCapturedElement();
      return;
    }

    const cleanup = () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      audio.removeAttribute('src');
      audio.load();
    };

    cleanup();
    setStatus('loading');

    const isStation = playable.kind === 'radio' || playable.kind === 'live';
    let disposed = false;
    const failStream = (failure: StreamFailure) => {
      if (disposed) {
        return;
      }
      clearTimeout(startTimer);
      if (!isStation) {
        const soundId = listenSoundId(playable);
        if (soundId) {
          reportUnplayableSound(soundId);
        }
        if (usePlayerStore.getState().skipFailed()) {
          toast.info(
            i18n.t('web:playbackErrorToast.skipped', {
              title: playable.title,
            }),
            { id: 'playback-skip' },
          );
          return;
        }
      }
      setStatus('error', streamFailureDescription(failure), failure);
      if (isStation) {
        useStationHealthStore.getState().markUnavailable(url, failure);
      }
    };
    const startTimer = isStation
      ? setTimeout(() => {
          if (usePlayerStore.getState().status === 'loading') {
            failStream({ reason: 'timeout' });
          }
        }, STREAM_START_TIMEOUT_MS)
      : undefined;

    // A play request that a newer load interrupted rejects with AbortError
    // after that load began. The newer source owns the status by then, so
    // marking it paused would stop a track that is still loading.
    const startPlayback = () => {
      void audio.play().catch((err: unknown) => {
        if (
          disposed ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return;
        }
        setStatus('paused');
      });
    };

    const onPlaying = () => {
      clearTimeout(startTimer);
      setStatus('playing');
      if (isStation) {
        useStationHealthStore.getState().markOk(url);
      }
    };
    // The element ran out of data mid-stream (slow network, a seek into an
    // unbuffered part). It fires `playing` again once audio resumes; until
    // then the player is loading, not playing. A pause is left alone.
    const onWaiting = () => {
      if (usePlayerStore.getState().status === 'playing') {
        setStatus('loading');
      }
    };
    const onPause = () => {
      if (!audio.ended) {
        setStatus('paused');
      }
    };
    const onEnded = () => {
      if (playable.kind === 'live' || playable.kind === 'radio') {
        return;
      }
      next();
    };
    let lastProgressUpdate = 0;
    const PROGRESS_THROTTLE_MS = 1000;
    const onTime = () => {
      const now = performance.now();
      if (now - lastProgressUpdate < PROGRESS_THROTTLE_MS) {
        return;
      }
      lastProgressUpdate = now;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setProgress(audio.currentTime, duration);
      updatePositionState(audio.currentTime, duration, audio.playbackRate);
    };
    const onSeeked = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      updatePositionState(audio.currentTime, duration, audio.playbackRate);
    };
    const onMetadata = () => {
      const pending = pendingSeekRef.current;
      pendingSeekRef.current = null;
      if (!pending || pending.id !== playable.id) {
        return;
      }
      try {
        audio.currentTime = pending.at;
      } catch {
        return;
      }
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setProgress(audio.currentTime, duration);
    };
    // crossOrigin is required for the shared analyser (see the graph
    // effect above): a media element source fed by a non-CORS stream
    // outputs silence, not just a dead visualizer. A host without CORS
    // headers (or a redirect without them) makes the CORS load fail, so
    // that stream falls back to a plain load on an element outside the
    // graph -- it plays, it just won't visualize.
    let triedFallback = knownWithoutCors;
    const onError = () => {
      if (audio.crossOrigin && !triedFallback) {
        triedFallback = true;
        if (isHls && hlsRef.current) {
          audio.crossOrigin = null;
          hlsRef.current.loadSource(url);
          return;
        }
        streamsWithoutCors.add(url);
        if (sourceRef.current) {
          replaceCapturedElement();
          return;
        }
        audio.crossOrigin = null;
        audio.src = url;
        startPlayback();
        return;
      }
      const code = audio.error?.code;
      const soundId = listenSoundId(playable);
      const now = Date.now();
      const lastRefresh = soundId ? (refreshedSoundAt.get(soundId) ?? 0) : 0;
      if (
        soundId &&
        isSignedStorageUrl(url) &&
        !refreshedStreamUrls.has(url) &&
        now - lastRefresh >= REFRESH_COOLDOWN_MS
      ) {
        refreshedStreamUrls.add(url);
        refreshedSoundAt.set(soundId, now);
        const resumeAt = audio.currentTime;
        void freshSoundStreamUrl(soundId).then((fresh) => {
          if (disposed) {
            return;
          }
          if (!fresh || fresh === url) {
            failStream(failureFromMediaError(code));
            return;
          }
          refreshedStreamUrls.add(fresh);
          const store = usePlayerStore.getState();
          store.setQueueSources({ [playable.id]: fresh });
          if (resumeAt > 1) {
            store.seekTo(resumeAt);
          }
        });
        return;
      }
      failStream(failureFromMediaError(code));
      if (isStation && code === MEDIA_ERR_SRC_NOT_SUPPORTED) {
        void probeRadioStream(url).then((probe) => {
          if (probe.state === 'failed') {
            failStream(probe.failure);
          } else if (probe.state === 'ok') {
            failStream({ reason: 'unsupported' });
          }
        });
      }
    };

    audio.crossOrigin = canAirPlay() || knownWithoutCors ? null : 'anonymous';
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('loadedmetadata', onMetadata);
    audio.addEventListener('error', onError);

    const playDirect = () => {
      audio.src = url;
      startPlayback();
    };

    if (!isHls || prefersNativeHls(audio)) {
      playDirect();
    } else {
      void loadHls()
        .then(({ default: HlsPlayer }) => {
          if (disposed) {
            return;
          }
          if (!HlsPlayer.isSupported()) {
            playDirect();
            return;
          }
          const hls = new HlsPlayer({
            liveDurationInfinity: true,
            enableWorker: true,
          });
          hlsRef.current = hls;
          let stationRecoveries = 0;
          hls.on(HlsPlayer.Events.FRAG_LOADED, () => {
            stationRecoveries = 0;
          });
          hls.on(HlsPlayer.Events.ERROR, (_e, data) => {
            if (!data.fatal) {
              return;
            }
            if (
              isStation &&
              data.type === 'networkError' &&
              stationRecoveries < STATION_HLS_RECOVERY_ATTEMPTS
            ) {
              stationRecoveries++;
              setTimeout(
                () => {
                  if (!disposed && hlsRef.current === hls) {
                    hls.startLoad();
                  }
                },
                STATION_HLS_RECOVERY_BASE_MS * 2 ** (stationRecoveries - 1),
              );
              return;
            }
            failStream(failureFromHlsError(data));
          });
          hls.loadSource(url);
          hls.attachMedia(audio);
          hls.on(HlsPlayer.Events.MANIFEST_PARSED, () => {
            startPlayback();
          });
        })
        .catch(() => {
          if (disposed) {
            return;
          }
          // The chunk can fail on a stale deploy or a flaky connection;
          // native playback is then the only way left to make sound.
          if (canPlayNativeHls(audio)) {
            playDirect();
            return;
          }
          failStream({ reason: 'unreachable' });
        });
    }

    return () => {
      disposed = true;
      clearTimeout(startTimer);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('loadedmetadata', onMetadata);
      audio.removeEventListener('error', onError);
      cleanup();
    };
  }, [
    playable?.id,
    playable?.streamUrl,
    restoredPending,
    reloadNonce,
    elementGeneration,
  ]);

  usePauseFade(audioRef, status, setPauseFade);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || seekTarget == null) {
      return;
    }
    if (audio.readyState < HTMLMediaElement.HAVE_METADATA) {
      pendingSeekRef.current = {
        id: usePlayerStore.getState().currentId,
        at: seekTarget,
      };
    } else {
      pendingSeekRef.current = null;
      try {
        audio.currentTime = seekTarget;
      } catch {
        // Some live HLS sources reject seeks — ignore.
      }
    }
    clearSeekTarget();
  }, [seekTarget, clearSeekTarget]);

  return (
    <>
      <audio
        key={elementGeneration}
        ref={audioRef}
        preload="none"
        className="hidden"
      />
      <ListenEventReporter
        soundId={listenSoundId(playable)}
        reported={listenReportedRef}
      />
    </>
  );
}

function selectCurrentItem(
  s: ReturnType<typeof usePlayerStore.getState>,
): QueueItem | null {
  return s.queue.find((item) => item.id === s.currentId) ?? null;
}

function listenSoundId(playable: TahtiPlayable | null): string | null {
  if (!playable || playable.kind !== 'sound') {
    return null;
  }
  if (!playable.id.startsWith('sound:')) {
    return null;
  }
  return playable.id.slice('sound:'.length) || null;
}

function setOptionalAction(
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null,
) {
  try {
    navigator.mediaSession.setActionHandler(action, handler);
  } catch {
    return;
  }
}

function clearPositionState() {
  if (
    !('mediaSession' in navigator) ||
    typeof navigator.mediaSession.setPositionState !== 'function'
  ) {
    return;
  }
  try {
    navigator.mediaSession.setPositionState();
  } catch {
    return;
  }
}

function updatePositionState(
  position: number,
  duration: number,
  playbackRate: number,
) {
  if (
    !('mediaSession' in navigator) ||
    typeof navigator.mediaSession.setPositionState !== 'function'
  ) {
    return;
  }
  // Live/radio streams report no finite duration; the API throws unless
  // 0 <= position <= duration and duration > 0.
  if (!(duration > 0) || position < 0 || position > duration) {
    return;
  }
  try {
    navigator.mediaSession.setPositionState({
      duration,
      position,
      playbackRate: playbackRate > 0 ? playbackRate : 1,
    });
  } catch {
    // Some browsers reject edge values despite the guard above.
  }
}

/**
 * Subscribes to elapsed time on its own so progress ticks re-render only
 * this null component, never AudioEngine's metadata/playback effects.
 */
function ListenEventReporter({
  soundId,
  reported,
}: {
  soundId: string | null;
  reported: { current: Set<string> };
}) {
  const pastThreshold = usePlayerStore(
    (state) => state.currentTime >= LISTEN_EVENT_AFTER_SEC,
  );

  useEffect(() => {
    if (!soundId || !pastThreshold || reported.current.has(soundId)) {
      return;
    }
    reported.current.add(soundId);
    void postListenEvent(soundId);
  }, [soundId, pastThreshold, reported]);

  return null;
}
