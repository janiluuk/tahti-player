import { useEffect, useRef, type RefObject } from 'react';

import { rampLevel } from '../lib/audioFade';

export const PAUSE_FADE_OUT_MS = 300;
export const RESUME_FADE_IN_MS = 500;

/**
 * Pauses and resumes the player's audio element with a short fade instead of
 * a hard cut: the level dips to silence before `pause()` and rises again
 * after `play()`. `setLevel` gets the level (0 to 1) to multiply the
 * volume by. Pressing play again mid-fade turns it back around from where
 * it was.
 */
export function usePauseFade(
  audioRef: RefObject<HTMLAudioElement | null>,
  status: string,
  setLevel: (level: number) => void,
): void {
  const levelRef = useRef(1);
  const generation = useRef(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const current = ++generation.current;
    const cancelled = () => generation.current !== current;
    const onLevel = (next: number) => {
      levelRef.current = next;
      setLevel(next);
    };
    if (status === 'playing') {
      if (audio.paused) {
        onLevel(0);
        void audio.play().catch(() => undefined);
      }
      if (levelRef.current < 1) {
        void rampLevel({
          from: levelRef.current,
          to: 1,
          ms: RESUME_FADE_IN_MS,
          onLevel,
          cancelled,
        });
      }
      return;
    }
    if (status === 'paused' && !audio.paused) {
      void rampLevel({
        from: levelRef.current,
        to: 0,
        ms: PAUSE_FADE_OUT_MS,
        onLevel,
        cancelled,
      }).then((done) => {
        if (done && !cancelled()) {
          audio.pause();
        }
      });
    }
  }, [audioRef, status, setLevel]);
}
