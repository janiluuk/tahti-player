import { toast } from 'sonner';
import { create } from 'zustand';

import type { QueueItem, RepeatMode } from '@tahti-player/model';

import type { EmbedPlaybackProvider, TahtiPlayable } from '../api/types';
import { isInternetRadioPlayableId } from '../content/radioStations';
import { FADE_IN_MS, FADE_OUT_MS, rampLevel } from '../lib/audioFade';
import {
  CHANNEL_CREDIT_PROVIDER,
  playableToTrack,
} from '../lib/playableToTrack';
import type { StreamFailure } from '../lib/streamFailure';
import { webT } from '../lib/webT';
import { useLayoutStore } from './layoutStore';
import { useLibraryStore } from './libraryStore';
import { peaksFor, rememberPeaks, type PeaksCache } from './peaksCache';

const FADE_START_TIMEOUT_MS = 4000;

export type PlaybackStatus =
  'idle' | 'loading' | 'playing' | 'paused' | 'error';

type PlayerState = {
  queue: QueueItem[];
  currentId: string | null;
  status: PlaybackStatus;
  error: string | null;
  /** Why the current source failed to load, while `status` is `error`. */
  failure: StreamFailure | null;
  volume: number;
  muted: boolean;
  /** Set while a channel that started on its own is playing muted: holds
   * what `muted` was before, to put back when the listener starts something
   * themselves. `null` whenever the mute is the listener's own. */
  autoplayRestoreMuted: boolean | null;
  /** Multiplier on the output level, 1 except while one source fades out
   * and the next fades in. The listener's `volume` is never touched. */
  fadeLevel: number;
  currentTime: number;
  duration: number;
  isLive: boolean;
  /** True only for an actual live human broadcast right now, not a 24/7
   * fallback rotation sharing the same `kind`/channel state -- drives the
   * LIVE badge specifically. `isLive` above still governs live-style
   * playback UI (no seekbar, shuffle disabled) for both cases. */
  isRealLive: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  /**
   * Id of a current track restored from the last session that has not been
   * loaded yet. While it is the current track and playback is paused, the
   * audio engine leaves it unloaded, so launching the app never starts audio.
   * Cleared as soon as the user plays (or navigates the queue).
   */
  restoredPending: string | null;
  /** True after the user has started playback at least once this session. */
  hasPlayed: boolean;
  /** Last radio/live station played — resumed automatically once a track detour finishes with nothing else queued. */
  lastRadioPlayable: TahtiPlayable | null;
  /** Whether the bottom player bar is shown; set true on play, false via hide. */
  playerBarVisible: boolean;
  /** Hides the bar until something plays again; the queue stays. */
  hidePlayerBar: () => void;
  /** Set by UI; AudioEngine applies to the media element then clears. */
  seekTarget: number | null;
  /** Bumped by `retry`; AudioEngine reloads the current source when it changes. */
  reloadNonce: number;
  /** Tracks skipped in a row because they would not load; resets on play. */
  failedSkips: number;
  /** Real waveform peaks for the current track (not stored on QueueItem /
   * Nuclear Track). Cleared when switching to a track without known peaks. */
  currentPeaks: number[] | null;
  /** Peaks remembered by playable id so queue skips keep real waveforms. */
  peaksById: PeaksCache;
  /** Shared Web Audio analyser for channel visualizers (set by AudioEngine). */
  analyser: AnalyserNode | null;
  setAnalyser: (analyser: AnalyserNode | null) => void;
  /** Global hidden `<audio>` element (set by AudioEngine) for waveform binding. */
  audioElement: HTMLAudioElement | null;
  setAudioElement: (el: HTMLAudioElement | null) => void;
  play: (item: TahtiPlayable, opts?: { enqueueRest?: TahtiPlayable[] }) => void;
  /** Plays `items[index]` with the full ordered list as the queue so
   * previous/next walk neighbors (e.g. Listen Radio row stations). */
  playFromList: (items: TahtiPlayable[], index: number) => void;
  /** Starts a channel nobody pressed play on: muted, because browsers refuse
   * sound without a gesture, until `unmuteAutoplay`. */
  autoplayMuted: (item: TahtiPlayable) => void;
  /** The listener asked to hear the channel that started muted. */
  unmuteAutoplay: () => void;
  /** Fades what is playing out, switches to `item` and fades it in. The
   * queue is kept: `item` goes in after the current track, so Previous
   * leads back. Resolves `false` when the listener changed track meanwhile. */
  fadeOverTo: (item: TahtiPlayable) => Promise<boolean>;
  enqueue: (item: TahtiPlayable) => void;
  /** Installs a queue saved by an earlier session: paused, nothing loaded, no history entry. */
  /** `resume` puts the restored current track back where it was, paused:
   * the seekbar shows the spot and the first play starts from it. */
  hydrateQueue: (
    items: TahtiPlayable[],
    currentId: string | null,
    resume?: { at: number; duration: number } | null,
  ) => void;
  /** Fills in (or replaces) stream URLs for queued items once resolved
   * (id -> URL); the first stream candidate follows so playback uses it. */
  setQueueSources: (sources: Record<string, string>) => void;
  /** Appends many at once (one update, one toast); skips ones already queued. */
  enqueueMany: (items: TahtiPlayable[]) => number;
  /** Insert right after the current track, replacing any earlier occurrence. */
  playNext: (item: TahtiPlayable) => void;
  /** Inserts many right after the current track, keeping their order. */
  playNextMany: (items: TahtiPlayable[]) => number;
  playQueueIndex: (id: string) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  /** One-shot reshuffle of queue order (distinct from `shuffle`, the
   * persistent next-track-selection mode) — keeps the current track in
   * place, randomizes everything after it. */
  shuffleQueueOrder: () => void;
  setStatus: (
    status: PlaybackStatus,
    error?: string | null,
    failure?: StreamFailure | null,
  ) => void;
  /** Loads the current source again after a stream error, keeping the queue.
   * `setStatus('playing')` from the error state does the same. */
  retry: () => void;
  setProgress: (currentTime: number, duration: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setRepeatMode: (mode: RepeatMode) => void;
  /** Seek VOD/archive to absolute seconds (no-op while live/radio). */
  seekTo: (seconds: number) => void;
  /** Relative seek from the current position (no-op while live/radio). */
  seekBy: (deltaSeconds: number) => void;
  clearSeekTarget: () => void;
  next: () => void;
  /** Moves past a track that would not load, so playback never stops on a
   * broken file. False when every queued track failed or nothing follows. */
  skipFailed: () => boolean;
  previous: () => void;
};

function toTrack(item: TahtiPlayable) {
  return playableToTrack(item);
}

function recordHistory(item: TahtiPlayable) {
  useLibraryStore.getState().pushHistory(item);
}

function toQueueItem(item: TahtiPlayable): QueueItem {
  return {
    id: item.id,
    track: toTrack(item),
    status: 'idle',
    addedAtIso: new Date().toISOString(),
  };
}

export function streamUrlFromQueueItem(qi: QueueItem): string | null {
  return (
    qi.track.streamCandidates?.[0]?.stream?.url ?? qi.track.source.url ?? null
  );
}

/** Providers whose queue items carry no stream URL — they play through the
 * shared player bar's own widget instead, keyed off `track.source.provider`. */
function isEmbedProvider(provider: string): provider is EmbedPlaybackProvider {
  return (
    provider === 'hearthis' ||
    provider === 'mixcloud' ||
    provider === 'spotify' ||
    provider === 'bandcamp' ||
    provider === 'mikseri'
  );
}

export function playableFromQueueItem(qi: QueueItem): TahtiPlayable | null {
  const url = streamUrlFromQueueItem(qi);
  const provider = qi.track.source.provider;
  if (!url && !isEmbedProvider(provider)) {
    return null;
  }
  const protocol = url
    ? qi.track.streamCandidates?.[0]?.stream?.protocol === 'hls'
      ? 'hls'
      : 'https'
    : 'https';
  const embed =
    !url && isEmbedProvider(provider)
      ? { provider, embedUri: qi.track.source.id }
      : undefined;
  const internetRadio = isInternetRadioPlayableId(qi.id);
  return {
    id: qi.id,
    kind:
      qi.id.startsWith('radio:') || internetRadio
        ? 'radio'
        : qi.id.startsWith('sound:')
          ? 'sound'
          : 'live',
    title: qi.track.title,
    artist: qi.track.artists.map((a) => a.name).join(', '),
    coverUrl: qi.track.artwork?.items[0]?.url,
    streamUrl: url ?? '',
    protocol,
    embed,
    sourceProvider: provider,
    channelSlug: internetRadio ? undefined : channelSlugFromQueueItem(qi),
  };
}

/** Only `live:` and `radio:` ids end in a channel slug; a `sound:` id ends in
 * the sound id, and an internet radio id in a station id. */
export function channelSlugFromQueueItem(qi: QueueItem): string | undefined {
  const credited = qi.track.artists.find(
    (artist) => artist.source?.provider === CHANNEL_CREDIT_PROVIDER,
  )?.source?.id;
  if (credited) {
    return credited;
  }
  const [prefix, slug] = qi.id.split(':');
  return (prefix === 'live' || prefix === 'radio') && slug ? slug : undefined;
}

const REPEAT_CYCLE: RepeatMode[] = ['off', 'all', 'one'];

export const usePlayerStore = create<PlayerState>((set, get) => ({
  queue: [],
  restoredPending: null,
  currentId: null,
  status: 'idle',
  error: null,
  failure: null,
  volume: 0.85,
  muted: false,
  autoplayRestoreMuted: null,
  fadeLevel: 1,
  currentTime: 0,
  duration: 0,
  isLive: true,
  isRealLive: false,
  shuffle: false,
  repeatMode: 'off',
  hasPlayed: false,
  lastRadioPlayable: null,
  playerBarVisible: true,
  seekTarget: null,
  reloadNonce: 0,
  failedSkips: 0,
  currentPeaks: null,
  peaksById: {},
  analyser: null,
  audioElement: null,

  setAnalyser: (analyser) => set({ analyser }),

  setAudioElement: (audioElement) => set({ audioElement }),

  hidePlayerBar: () => set({ playerBarVisible: false }),

  play: (item, opts) => {
    const head = toQueueItem(item);
    const rest = (opts?.enqueueRest ?? []).map(toQueueItem);
    const queue = [head, ...rest.filter((r) => r.id !== head.id)];
    const isRadioOrLive = item.kind === 'live' || item.kind === 'radio';
    const peaks = item.peaks?.length ? item.peaks : null;
    recordHistory(item);
    set((s) => ({
      queue,
      currentId: head.id,
      status: item.embed ? 'paused' : 'loading',
      error: null,
      failure: null,
      currentTime: 0,
      duration: 0,
      seekTarget: null,
      currentPeaks: peaks,
      peaksById: rememberPeaks(s.peaksById, head.id, peaks),
      isLive: isRadioOrLive,
      isRealLive: isRadioOrLive && Boolean(item.isRealLive),
      hasPlayed: true,
      lastRadioPlayable: isRadioOrLive ? item : s.lastRadioPlayable,
      playerBarVisible: true,
      ...(s.autoplayRestoreMuted === null
        ? {}
        : { muted: s.autoplayRestoreMuted, autoplayRestoreMuted: null }),
    }));
  },

  playFromList: (items, index) => {
    if (items.length === 0) {
      return;
    }
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    const item = items[clamped]!;
    const queue = items.map(toQueueItem);
    const isRadioOrLive = item.kind === 'live' || item.kind === 'radio';
    const peaks = item.peaks?.length ? item.peaks : null;
    recordHistory(item);
    set((s) => ({
      queue,
      currentId: item.id,
      status: item.embed ? 'paused' : 'loading',
      error: null,
      failure: null,
      currentTime: 0,
      duration: 0,
      seekTarget: null,
      currentPeaks: peaks,
      peaksById: rememberPeaks(s.peaksById, item.id, peaks),
      isLive: isRadioOrLive,
      isRealLive: isRadioOrLive && Boolean(item.isRealLive),
      hasPlayed: true,
      lastRadioPlayable: isRadioOrLive ? item : s.lastRadioPlayable,
      playerBarVisible: true,
      ...(s.autoplayRestoreMuted === null
        ? {}
        : { muted: s.autoplayRestoreMuted, autoplayRestoreMuted: null }),
    }));
  },

  autoplayMuted: (item) => {
    const before = get().autoplayRestoreMuted ?? get().muted;
    const hadPlayed = get().hasPlayed;
    // Muted before the source changes, so the element is silent by the time
    // the engine asks it to play.
    set({ muted: true, autoplayRestoreMuted: null });
    get().play(item);
    set({ autoplayRestoreMuted: before, hasPlayed: hadPlayed });
  },

  unmuteAutoplay: () =>
    set({ muted: false, autoplayRestoreMuted: null, hasPlayed: true }),

  fadeOverTo: async (item) => {
    const from = get().currentId;
    const setLevel = (fadeLevel: number) => set({ fadeLevel });
    const faded = await rampLevel({
      from: get().fadeLevel,
      to: 0,
      ms: FADE_OUT_MS,
      onLevel: setLevel,
      cancelled: () => get().currentId !== from,
    });
    if (!faded) {
      setLevel(1);
      return false;
    }
    get().playNext(item);
    get().playQueueIndex(item.id);
    set({ isRealLive: Boolean(item.isRealLive) });
    // Stay silent until the new source has sound, or give up waiting.
    await new Promise<void>((resolve) => {
      const timer = setTimeout(done, FADE_START_TIMEOUT_MS);
      const unsubscribe = usePlayerStore.subscribe((s) => {
        if (s.status !== 'loading' || s.currentId !== item.id) {
          done();
        }
      });
      function done() {
        clearTimeout(timer);
        unsubscribe();
        resolve();
      }
    });
    const arrived = await rampLevel({
      from: 0,
      to: 1,
      ms: FADE_IN_MS,
      onLevel: setLevel,
      cancelled: () => get().currentId !== item.id,
    });
    setLevel(1);
    return arrived;
  },

  enqueue: (item) => {
    const qi = toQueueItem(item);
    const wasBarVisible = get().playerBarVisible;
    const alreadyQueued = get().queue.some((q) => q.id === qi.id);
    set((s) => {
      if (s.queue.some((q) => q.id === qi.id)) {
        return s;
      }
      return { queue: [...s.queue, qi], playerBarVisible: true };
    });
    if (alreadyQueued) {
      return;
    }
    // The player bar auto-shows itself above, but its queue strip is a
    // separately toggled section (layoutStore.bottomQueueOpen) that does
    // NOT auto-open -- without a toast, adding to queue while it's
    // collapsed (or the bar itself was hidden) gives no feedback at all.
    if (!wasBarVisible || !useLayoutStore.getState().bottomQueueOpen) {
      toast(
        webT()('playerStoreLeftovers.addedNamedToQueue', { title: item.title }),
      );
    }
  },

  hydrateQueue: (items, currentId, resume = null) => {
    const queue = items.map(toQueueItem);
    const current = queue.some((q) => q.id === currentId) ? currentId : null;
    const peaksById = items.reduce(
      (cache, item) => rememberPeaks(cache, item.id, item.peaks),
      get().peaksById,
    );
    const currentItem = items.find((item) => item.id === current);
    const restoredLive =
      currentItem?.kind === 'radio' || currentItem?.kind === 'live';
    const resumeAt = current && !restoredLive && resume ? resume.at : null;
    set({
      peaksById,
      currentPeaks: current ? peaksFor(peaksById, current) : null,
      queue,
      currentId: current,
      isLive: current ? restoredLive : true,
      isRealLive: restoredLive && Boolean(currentItem?.isRealLive),
      status: current ? 'paused' : 'idle',
      restoredPending: current,
      error: null,
      failure: null,
      currentTime: resumeAt ?? 0,
      duration: resumeAt != null ? (resume?.duration ?? 0) : 0,
      seekTarget: resumeAt,
      playerBarVisible: queue.length > 0,
    });
  },

  setQueueSources: (sources) =>
    set((s) => ({
      queue: s.queue.map((qi) => {
        const url = sources[qi.id];
        if (!url) {
          return qi;
        }
        const [first, ...restCandidates] = qi.track.streamCandidates ?? [];
        return {
          ...qi,
          track: {
            ...qi.track,
            source: { ...qi.track.source, url },
            streamCandidates: first?.stream
              ? [
                  { ...first, stream: { ...first.stream, url } },
                  ...restCandidates,
                ]
              : qi.track.streamCandidates,
          },
        };
      }),
    })),

  enqueueMany: (items) => {
    const queued = new Set(get().queue.map((q) => q.id));
    const fresh = items.map(toQueueItem).filter((qi) => {
      if (queued.has(qi.id)) {
        return false;
      }
      queued.add(qi.id);
      return true;
    });
    if (!fresh.length) {
      return 0;
    }
    set((s) => ({ queue: [...s.queue, ...fresh], playerBarVisible: true }));
    toast(webT()('playerStoreLeftovers.addedToQueue', { count: fresh.length }));
    return fresh.length;
  },

  playNextMany: (items) => {
    const incoming = items.map(toQueueItem);
    const ids = new Set(incoming.map((qi) => qi.id));
    set((s) => {
      const rest = s.queue.filter((q) => !ids.has(q.id));
      const currentIdx = s.currentId
        ? rest.findIndex((q) => q.id === s.currentId)
        : -1;
      const insertAt = currentIdx + 1;
      return {
        queue: [
          ...rest.slice(0, insertAt),
          ...incoming,
          ...rest.slice(insertAt),
        ],
        playerBarVisible: true,
      };
    });
    return incoming.length;
  },

  playNext: (item) => {
    const qi = toQueueItem(item);
    set((s) => {
      const withoutExisting = s.queue.filter((q) => q.id !== qi.id);
      const currentIdx = s.currentId
        ? withoutExisting.findIndex((q) => q.id === s.currentId)
        : -1;
      const insertAt = currentIdx + 1;
      const queue = [
        ...withoutExisting.slice(0, insertAt),
        qi,
        ...withoutExisting.slice(insertAt),
      ];
      return { queue, playerBarVisible: true };
    });
  },

  playQueueIndex: (id) => {
    const qi = get().queue.find((q) => q.id === id);
    if (!qi) {
      return;
    }
    const playable = playableFromQueueItem(qi);
    if (playable) {
      recordHistory(playable);
    }
    const isRadioOrLive =
      playable?.kind === 'live' || playable?.kind === 'radio';
    set({
      currentId: id,
      status: playable?.embed ? 'paused' : 'loading',
      error: null,
      failure: null,
      currentTime: 0,
      seekTarget: null,
      currentPeaks: peaksFor(get().peaksById, id),
      isLive: isRadioOrLive,
      // playableFromQueueItem rebuilds a TahtiPlayable from the queued
      // Track, which never carried isRealLive through -- conservatively
      // false here rather than guessing, so a rotation never falsely
      // reads as LIVE. Only play() (the normal way to start a live
      // channel) has the real signal.
      isRealLive: false,
      hasPlayed: true,
      lastRadioPlayable:
        isRadioOrLive && playable ? playable : get().lastRadioPlayable,
      playerBarVisible: true,
    });
  },

  removeFromQueue: (id) => {
    set((s) => {
      const removedAt = s.queue.findIndex((q) => q.id === id);
      const queue = s.queue.filter((q) => q.id !== id);
      // The track after the removed current one takes its place, so playback
      // carries on from there rather than jumping back to the top.
      const currentId =
        s.currentId === id
          ? (queue[removedAt]?.id ?? queue[removedAt - 1]?.id ?? null)
          : s.currentId;
      return {
        queue,
        currentId,
        status: currentId ? s.status : 'idle',
        // A restored current track that disappears hands its "not loaded yet"
        // state to whatever becomes current, so nothing starts on its own.
        restoredPending:
          s.restoredPending === id ? currentId : s.restoredPending,
      };
    });
  },

  clearQueue: () =>
    set({
      queue: [],
      currentId: null,
      status: 'idle',
      error: null,
      failure: null,
      currentTime: 0,
      duration: 0,
    }),

  reorderQueue: (fromIndex, toIndex) => {
    set((s) => {
      if (
        fromIndex < 0 ||
        fromIndex >= s.queue.length ||
        toIndex < 0 ||
        toIndex >= s.queue.length ||
        fromIndex === toIndex
      ) {
        return s;
      }
      const queue = [...s.queue];
      const [moved] = queue.splice(fromIndex, 1);
      if (!moved) {
        return s;
      }
      queue.splice(toIndex, 0, moved);
      return { queue };
    });
  },

  shuffleQueueOrder: () => {
    set((s) => {
      const currentIndex = s.currentId
        ? s.queue.findIndex((q) => q.id === s.currentId)
        : -1;
      const head = currentIndex >= 0 ? [s.queue[currentIndex]!] : [];
      const rest = s.queue.filter((_, i) => i !== currentIndex);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j]!, rest[i]!];
      }
      return { queue: [...head, ...rest] };
    });
  },

  setStatus: (status, error = null, failure = null) => {
    // A failed element can't be played again in place; a play request
    // after an error has to load the source from scratch.
    if (status === 'playing' && get().status === 'error') {
      get().retry();
      return;
    }
    // An embed-only track plays in the provider's own widget, which Tahti
    // can't drive or observe. Its status stays 'paused' so nothing claims
    // it is playing; a play request mounts the widget again with autoplay.
    const { queue, currentId } = get();
    const currentItem = queue.find((item) => item.id === currentId);
    if (currentItem && playableFromQueueItem(currentItem)?.embed) {
      set((s) => ({
        status: 'paused',
        error: null,
        failure: null,
        restoredPending: status === 'playing' ? null : s.restoredPending,
        reloadNonce: status === 'playing' ? s.reloadNonce + 1 : s.reloadNonce,
        playerBarVisible: status === 'playing' || s.playerBarVisible,
      }));
      return;
    }
    set((s) => ({
      status,
      error,
      failure: status === 'error' ? failure : null,
      failedSkips: status === 'playing' ? 0 : s.failedSkips,
      restoredPending:
        status === 'playing' || status === 'loading' ? null : s.restoredPending,
      playerBarVisible:
        status === 'playing' || status === 'loading' || s.playerBarVisible,
    }));
  },

  retry: () =>
    set((s) =>
      s.currentId
        ? {
            status: 'loading',
            error: null,
            failure: null,
            restoredPending: null,
            reloadNonce: s.reloadNonce + 1,
            playerBarVisible: true,
          }
        : {},
    ),

  setProgress: (currentTime, duration) => set({ currentTime, duration }),

  setVolume: (volume) =>
    set({
      volume,
      muted: volume === 0 ? true : false,
      autoplayRestoreMuted: null,
    }),

  toggleMute: () =>
    set((s) => ({ muted: !s.muted, autoplayRestoreMuted: null })),

  toggleShuffle: () => {
    const { isLive } = get();
    if (isLive) {
      return;
    }
    set((s) => ({ shuffle: !s.shuffle }));
  },

  cycleRepeat: () => {
    const { isLive, repeatMode } = get();
    if (isLive) {
      set({ repeatMode: repeatMode === 'off' ? 'all' : 'off' });
      return;
    }
    const idx = REPEAT_CYCLE.indexOf(repeatMode);
    set({ repeatMode: REPEAT_CYCLE[(idx + 1) % REPEAT_CYCLE.length]! });
  },

  setRepeatMode: (repeatMode) => set({ repeatMode }),

  seekTo: (seconds) => {
    const { isLive, duration } = get();
    if (isLive) {
      return;
    }
    const max = duration > 0 ? duration : seconds;
    const clamped = Math.max(0, Math.min(max, seconds));
    set({ seekTarget: clamped, currentTime: clamped });
  },

  seekBy: (deltaSeconds) => {
    get().seekTo(get().currentTime + deltaSeconds);
  },

  clearSeekTarget: () => set({ seekTarget: null }),

  next: () => {
    const { queue, currentId, shuffle, repeatMode, isLive, lastRadioPlayable } =
      get();
    if (!currentId || queue.length === 0) {
      return;
    }

    if (repeatMode === 'one' && !isLive) {
      get().playQueueIndex(currentId);
      return;
    }

    const idx = queue.findIndex((q) => q.id === currentId);

    if (shuffle && !isLive && queue.length > 1) {
      const others = queue.filter((q) => q.id !== currentId);
      const pick = others[Math.floor(Math.random() * others.length)];
      if (pick) {
        get().playQueueIndex(pick.id);
      }
      return;
    }

    const nextItem = queue[idx + 1];
    if (nextItem) {
      get().playQueueIndex(nextItem.id);
      return;
    }
    // A station list has no single-item repeat: any repeat loops the list.
    if (
      (repeatMode === 'all' || (isLive && repeatMode !== 'off')) &&
      queue[0]
    ) {
      get().playQueueIndex(queue[0].id);
      return;
    }
    // Nothing left queued — if a track detour interrupted radio, resume it.
    if (!isLive && lastRadioPlayable) {
      get().play(lastRadioPlayable);
    }
  },

  skipFailed: () => {
    const s = get();
    const idx = s.currentId
      ? s.queue.findIndex((q) => q.id === s.currentId)
      : -1;
    const nextItem =
      idx >= 0 && s.failedSkips + 1 < s.queue.length
        ? (s.queue[idx + 1] ??
          (s.repeatMode !== 'off' ? s.queue[0] : undefined))
        : undefined;
    if (nextItem && nextItem.id !== s.currentId) {
      set({ failedSkips: s.failedSkips + 1 });
      s.playQueueIndex(nextItem.id);
      return true;
    }
    if (!s.isLive && s.lastRadioPlayable) {
      s.play(s.lastRadioPlayable);
      return true;
    }
    return false;
  },

  previous: () => {
    const { queue, currentId, currentTime, isLive, repeatMode } = get();
    if (!currentId || queue.length === 0) {
      return;
    }
    // Restart current VOD if >3s in (Nuclear-style), else go previous
    if (!isLive && currentTime > 3) {
      get().seekTo(0);
      return;
    }
    const idx = queue.findIndex((q) => q.id === currentId);
    const prev =
      queue[idx - 1] ??
      (isLive && repeatMode !== 'off' ? queue[queue.length - 1] : undefined);
    if (prev && prev.id !== currentId) {
      get().playQueueIndex(prev.id);
    }
  },
}));
