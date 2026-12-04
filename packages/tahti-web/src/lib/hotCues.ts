import { usePlayerStore } from '../stores/playerStore';

export const HOT_CUE_SLOTS = 8;

/** Slot colors when a cue has none of its own (A-H). */
export const HOT_CUE_COLORS = [
  '#e5484d',
  '#f76b15',
  '#ffc53d',
  '#46a758',
  '#00a2c7',
  '#3e63dd',
  '#8e4ec6',
  '#d6409f',
] as const;

/** How long a jump waits for a track it just started to begin playing. */
const START_TIMEOUT_MS = 15_000;

export const hotCueLetter = (slot: number) => String.fromCharCode(65 + slot);

export const hotCueColor = (cue: { slot: number; color: string }) =>
  cue.color || HOT_CUE_COLORS[cue.slot % HOT_CUE_COLORS.length]!;

/** `1:05.250` style position. */
export function formatCuePosition(seconds: number): string {
  const whole = Math.max(0, seconds);
  const minutes = Math.floor(whole / 60);
  const rest = (whole - minutes * 60).toFixed(3).padStart(6, '0');
  return `${minutes}:${rest}`;
}

const playableId = (trackId: string) => `local:${trackId}`;

/**
 * Seeks to `seconds` in a library track. When the track is not the one
 * playing, `play` starts it and the seek happens once the player knows its
 * length (a seek before that would be clamped to zero). Returns a cancel.
 */
export function jumpToPosition(
  trackId: string,
  seconds: number,
  play: () => void,
): () => void {
  const id = playableId(trackId);
  if (usePlayerStore.getState().currentId === id) {
    usePlayerStore.getState().seekTo(seconds);
    return () => undefined;
  }
  let unsubscribe: () => void = () => undefined;
  const stop = () => {
    unsubscribe();
    clearTimeout(timer);
  };
  const timer = setTimeout(stop, START_TIMEOUT_MS);
  unsubscribe = usePlayerStore.subscribe((state) => {
    if (state.currentId === id && state.duration > 0) {
      stop();
      state.seekTo(seconds);
    }
  });
  play();
  return stop;
}

/**
 * How far past a loop's end still counts as reaching it (rAF + audio clock
 * are tight; a larger gap means the listener sought away).
 */
const LOOP_OVERSHOOT_SECONDS = 0.12;

function playbackTime(trackPlayableId: string): number {
  const state = usePlayerStore.getState();
  const audio = state.audioElement;
  if (
    audio &&
    state.currentId === trackPlayableId &&
    Number.isFinite(audio.currentTime)
  ) {
    return audio.currentTime;
  }
  return state.currentTime;
}

/**
 * Plays `start`..`end` of a library track over and over: jumps to `start`
 * (starting the track with `play` when needed), then seeks back to `start`
 * each time playback reaches `end`. Timing follows the audio element's clock
 * via `requestAnimationFrame` (with a store subscribe fallback for tests and
 * when the element is not ready). The loop ends when the returned stop is
 * called, another track plays or the listener seeks outside it; `onExit`
 * runs for the last two.
 */
export function loopRegion(
  trackId: string,
  start: number,
  end: number,
  play: () => void,
  onExit?: () => void,
): () => void {
  const id = playableId(trackId);
  let started = usePlayerStore.getState().currentId === id;
  // Progress reported before the jump lands (zero while a track starts, or the
  // old position) must not count as seeking away.
  let armed = false;
  let active = true;
  let raf = 0;
  let wrapping = false;
  const cancelJump = jumpToPosition(trackId, start, play);
  const exit = () => {
    stop();
    onExit?.();
  };
  const stop = () => {
    if (!active) {
      return;
    }
    active = false;
    cancelJump();
    cancelAnimationFrame(raf);
    unsubscribe();
  };
  const evaluate = () => {
    if (!active || wrapping) {
      return;
    }
    const state = usePlayerStore.getState();
    if (state.currentId !== id) {
      if (started) {
        exit();
      }
      return;
    }
    started = true;
    const time = playbackTime(id);
    if (!armed) {
      armed = time >= start && time <= end + LOOP_OVERSHOOT_SECONDS;
      if (!armed) {
        return;
      }
    }
    if (time < start - LOOP_OVERSHOOT_SECONDS) {
      exit();
    } else if (time >= end && time <= end + LOOP_OVERSHOOT_SECONDS) {
      wrapping = true;
      const audio = state.audioElement;
      if (audio && state.currentId === id) {
        try {
          audio.currentTime = start;
        } catch {
          /* element may reject until metadata is ready */
        }
      }
      state.seekTo(start);
      wrapping = false;
    } else if (time > end) {
      exit();
    }
  };
  const tick = () => {
    if (!active) {
      return;
    }
    evaluate();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  const unsubscribe = usePlayerStore.subscribe(() => {
    evaluate();
  });
  return stop;
}

/** Bar lines (every fourth beat from the first beat) inside `duration`, thinned to at most `max`. */
export function barLines(
  firstBeat: number,
  bpm: number,
  duration: number,
  max = 200,
): number[] {
  if (!(bpm > 0) || !(duration > 0) || firstBeat < 0) {
    return [];
  }
  const bar = (4 * 60) / bpm;
  const count = Math.floor((duration - firstBeat) / bar) + 1;
  if (count <= 0) {
    return [];
  }
  const every = Math.max(1, Math.ceil(count / max));
  const lines: number[] = [];
  for (let index = 0; index < count; index += every) {
    lines.push(firstBeat + index * bar);
  }
  return lines;
}
