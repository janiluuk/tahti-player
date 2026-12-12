import { rampLevel } from './audioFade';

type Tail = {
  audio: HTMLAudioElement;
  src: string;
  generation: number;
};

let tail: Tail | null = null;
let generation = 0;
let volumeWritable: boolean | null = null;

/** iOS keeps `audio.volume` at 1 whatever is written, so a second element
 * can't fade there and the crossfade is skipped. */
export function canFadeElementVolume(): boolean {
  if (volumeWritable === null) {
    const probe = new Audio();
    probe.volume = 0.5;
    volumeWritable = probe.volume === 0.5;
  }
  return volumeWritable;
}

function release(old: Tail | null) {
  if (!old) {
    return;
  }
  old.audio.pause();
  old.audio.removeAttribute('src');
  old.audio.load();
}

/** Starts loading the outgoing track's ending on a spare element before
 * the switch, so the overlap starts without a buffering gap. */
export function prepareCrossfadeTail(src: string, at: number): void {
  if (tail?.src === src) {
    return;
  }
  release(tail);
  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = src;
  const seek = () => {
    audio.currentTime = at;
  };
  audio.addEventListener('loadedmetadata', seek, { once: true });
  tail = { audio, src, generation: ++generation };
}

/** Keeps the outgoing track playing from `at` on a spare element and fades
 * it from `level` to silence over `ms`, then lets the element go. */
export function startCrossfadeTail(opts: {
  src: string;
  at: number;
  level: number;
  muted: boolean;
  ms: number;
}): void {
  const { src, at, level, muted, ms } = opts;
  if (tail?.src !== src) {
    release(tail);
    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = src;
    tail = { audio, src, generation: ++generation };
  } else {
    tail.generation = ++generation;
  }
  const current = tail;
  const { audio } = current;
  audio.muted = muted;
  audio.volume = level;
  try {
    audio.currentTime = at;
  } catch {
    audio.addEventListener(
      'loadedmetadata',
      () => {
        audio.currentTime = at;
      },
      { once: true },
    );
  }
  void audio.play().catch(() => undefined);
  void rampLevel({
    from: 1,
    to: 0,
    ms,
    onLevel: (value) => {
      audio.volume = level * value;
    },
    cancelled: () => current.generation !== generation,
  }).then((done) => {
    if (done && tail === current) {
      release(current);
      tail = null;
    }
  });
}

/** Silences and drops any outgoing track still fading (pause, a station
 * starting, the engine going away). */
export function stopCrossfadeTail(): void {
  generation++;
  release(tail);
  tail = null;
}
