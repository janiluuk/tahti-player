import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';

import type { TahtiPlayable } from '../api/types';
import { rampLevel } from '../lib/audioFade';
import {
  canFadeElementVolume,
  prepareCrossfadeTail,
  startCrossfadeTail,
  stopCrossfadeTail,
} from '../lib/crossfadeTail';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { playableFromQueueItem, usePlayerStore } from '../stores/playerStore';

/** A skip blends quicker than the end of a track does. */
export const SKIP_CROSSFADE_MAX_SECONDS = 1.5;
/** Mixes and DJ sets blend on their own; anything this long is left alone. */
export const MIX_MIN_SECONDS = 20 * 60;
const PREPARE_AHEAD_SECONDS = 5;
const INCOMING_WAIT_MS = 8000;

/** Only uploaded tracks crossfade: never stations, live shows, HLS or
 * embeds. */
export function crossfades(playable: TahtiPlayable | null): boolean {
  return Boolean(
    playable &&
    playable.kind === 'sound' &&
    !playable.embed &&
    playable.protocol !== 'hls' &&
    playable.streamUrl,
  );
}

/** Whether moving on from the current track lands on a different track. */
export function hasNextTrack(
  s: Pick<
    ReturnType<typeof usePlayerStore.getState>,
    'queue' | 'currentId' | 'shuffle' | 'repeatMode'
  >,
): boolean {
  if (!s.currentId || s.repeatMode === 'one') {
    return false;
  }
  if (s.shuffle) {
    return s.queue.length > 1;
  }
  const idx = s.queue.findIndex((item) => item.id === s.currentId);
  return idx >= 0 && (idx + 1 < s.queue.length || s.repeatMode === 'all');
}

function incomingPlayable(): TahtiPlayable | null {
  const s = usePlayerStore.getState();
  const item = s.queue.find((q) => q.id === s.currentId);
  return item ? playableFromQueueItem(item) : null;
}

/**
 * Crossfades between tracks: near the end of a track the next one starts
 * early, and on any switch while playing the outgoing track keeps going on
 * a spare element, fading out while the new one fades in (the returned
 * level, a multiplier for the main element's volume). Call it before the
 * engine's source effect so the outgoing element is read before it is
 * cleared.
 */
export function useCrossfade(
  audioRef: RefObject<HTMLAudioElement | null>,
  playable: TahtiPlayable | null,
  status: string,
  elementGeneration: number,
): number {
  const seconds = usePlaybackPrefsStore((s) => s.crossfadeSeconds);
  const [level, setLevel] = useState(1);
  const unmounting = useRef(false);
  const advancedEarly = useRef(false);
  const pendingFadeMs = useRef(0);
  const fadeGeneration = useRef(0);
  const settingsRef = useRef(seconds);
  settingsRef.current = seconds;

  useEffect(() => {
    unmounting.current = false;
    return () => {
      unmounting.current = true;
      stopCrossfadeTail();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !crossfades(playable) || seconds <= 0) {
      return;
    }
    let advanced = false;
    const onTime = () => {
      const { duration, currentTime } = audio;
      if (
        advanced ||
        audio.paused ||
        !Number.isFinite(duration) ||
        duration >= MIX_MIN_SECONDS ||
        duration < seconds * 3 ||
        !canFadeElementVolume() ||
        !hasNextTrack(usePlayerStore.getState())
      ) {
        return;
      }
      const left = duration - currentTime;
      if (left <= seconds + PREPARE_AHEAD_SECONDS && audio.currentSrc) {
        prepareCrossfadeTail(audio.currentSrc, currentTime + 1);
      }
      if (left <= seconds) {
        advanced = true;
        advancedEarly.current = true;
        usePlayerStore.getState().next();
      }
    };
    audio.addEventListener('timeupdate', onTime);
    return () => audio.removeEventListener('timeupdate', onTime);
  }, [audioRef, playable, seconds, elementGeneration]);

  useEffect(() => {
    const outgoing = playable;
    return () => {
      const early = advancedEarly.current;
      advancedEarly.current = false;
      const audio = audioRef.current;
      const fadeSeconds = settingsRef.current;
      if (
        unmounting.current ||
        !audio ||
        fadeSeconds <= 0 ||
        audio.paused ||
        audio.ended ||
        !audio.currentSrc ||
        !crossfades(outgoing) ||
        !crossfades(incomingPlayable()) ||
        !Number.isFinite(audio.duration) ||
        audio.duration >= MIX_MIN_SECONDS ||
        !canFadeElementVolume()
      ) {
        return;
      }
      const ms =
        (early
          ? fadeSeconds
          : Math.min(fadeSeconds, SKIP_CROSSFADE_MAX_SECONDS)) * 1000;
      startCrossfadeTail({
        src: audio.currentSrc,
        at: audio.currentTime,
        level: audio.volume,
        muted: audio.muted,
        ms,
      });
      pendingFadeMs.current = ms;
      fadeGeneration.current++;
      setLevel(0);
    };
  }, [audioRef, playable?.id]);

  useEffect(() => {
    if (status === 'paused' || status === 'error') {
      stopCrossfadeTail();
    }
    const ms = pendingFadeMs.current;
    if (!ms) {
      return;
    }
    const mine = fadeGeneration.current;
    if (status === 'playing') {
      pendingFadeMs.current = 0;
      void rampLevel({
        from: 0,
        to: 1,
        ms,
        onLevel: setLevel,
        cancelled: () => fadeGeneration.current !== mine,
      });
      return;
    }
    if (status !== 'loading') {
      pendingFadeMs.current = 0;
      setLevel(1);
      return;
    }
    const timer = setTimeout(() => {
      if (fadeGeneration.current === mine && pendingFadeMs.current) {
        pendingFadeMs.current = 0;
        setLevel(1);
      }
    }, INCOMING_WAIT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  return level;
}
