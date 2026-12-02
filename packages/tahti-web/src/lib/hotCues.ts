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
