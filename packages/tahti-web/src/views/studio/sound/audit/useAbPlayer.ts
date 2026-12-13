import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type AbSide = 'a' | 'b';

type Playing = {
  source: AudioBufferSourceNode;
  side: AbSide;
  startedAt: number;
};

/** Plays the original (A) or the polished preview (B) from one shared
 * position in the original's timeline, so switching sides keeps the same
 * moment of the song. */
export function useAbPlayer(
  original: AudioBuffer | null,
  preview: { channels: Float32Array[]; offsetSec: number } | null,
) {
  const ctxRef = useRef<AudioContext | null>(null);
  const playingRef = useRef<Playing | null>(null);
  const [side, setSide] = useState<AbSide>('a');
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const positionRef = useRef(0);

  const offsetSec = preview?.offsetSec ?? 0;
  const previewBuffer = useMemo(() => {
    if (!preview || !original || preview.channels.length === 0) {
      return null;
    }
    const length = preview.channels[0]!.length;
    if (length === 0) {
      return null;
    }
    const buffer = new AudioBuffer({
      numberOfChannels: preview.channels.length,
      length,
      sampleRate: original.sampleRate,
    });
    preview.channels.forEach((channel, i) =>
      buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, i),
    );
    return buffer;
  }, [preview, original]);

  const stop = useCallback(() => {
    const current = playingRef.current;
    playingRef.current = null;
    if (current) {
      current.source.onended = null;
      try {
        current.source.stop();
      } catch {
        return;
      }
    }
  }, []);

  const start = useCallback(
    (nextSide: AbSide, at: number) => {
      const buffer = nextSide === 'a' ? original : previewBuffer;
      if (!buffer) {
        return;
      }
      stop();
      ctxRef.current ??= new AudioContext();
      const ctx = ctxRef.current;
      void ctx.resume().catch(() => undefined);
      const offset = Math.min(
        buffer.duration,
        Math.max(0, nextSide === 'a' ? at : at - offsetSec),
      );
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (playingRef.current?.source === source) {
          playingRef.current = null;
          setPlaying(false);
        }
      };
      source.start(0, offset);
      playingRef.current = {
        source,
        side: nextSide,
        startedAt: ctx.currentTime - offset,
      };
      setPlaying(true);
    },
    [original, previewBuffer, offsetSec, stop],
  );

  useEffect(() => {
    if (!playing) {
      return;
    }
    let frame = 0;
    const tick = () => {
      const current = playingRef.current;
      const ctx = ctxRef.current;
      if (current && ctx) {
        const elapsed = ctx.currentTime - current.startedAt;
        const at = current.side === 'a' ? elapsed : elapsed + offsetSec;
        positionRef.current = at;
        setPosition(at);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, offsetSec]);

  useEffect(() => {
    if (playingRef.current?.side === 'b') {
      if (previewBuffer) {
        start('b', positionRef.current);
      } else {
        stop();
        setPlaying(false);
      }
    }
  }, [previewBuffer, start, stop]);

  useEffect(
    () => () => {
      stop();
      void ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
    },
    [stop],
  );

  const choose = (next: AbSide) => {
    setSide(next);
    if (playingRef.current) {
      start(next, positionRef.current);
    }
  };

  const toggle = () => {
    if (playingRef.current) {
      stop();
      setPlaying(false);
    } else {
      start(side, positionRef.current);
    }
  };

  const seek = (at: number) => {
    positionRef.current = Math.max(0, at);
    setPosition(positionRef.current);
    if (playingRef.current) {
      start(playingRef.current.side, positionRef.current);
    }
  };

  return {
    side,
    choose,
    playing,
    toggle,
    position,
    seek,
    hasPreview: previewBuffer !== null,
    previewDuration: previewBuffer?.duration ?? 0,
    offsetSec,
  };
}
