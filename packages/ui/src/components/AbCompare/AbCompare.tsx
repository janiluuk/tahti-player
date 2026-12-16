import { PauseIcon, PlayIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../utils';
import { Button } from '../Button';
import { Waveform } from '../Waveform';

export type AbSide = 'a' | 'b';

export type AbCompareSource = {
  label: string;
  /** Short line under the label, e.g. "As uploaded". */
  description?: string;
  src: string;
};

export type AbCompareProps = {
  a: AbCompareSource;
  b: AbCompareSource;
  durationSec: number;
  /** Peaks for the shared seek bar (the original's shape fits both). */
  peaks?: number[] | null;
  peaksB?: number[] | null;
  labels: {
    play: string;
    pause: string;
    /** Name of the A/B choice for screen readers. */
    compare: string;
    /** "Now playing" marker on the audible side. */
    listening: string;
  };
  defaultSide?: AbSide;
  onSideChange?: (side: AbSide) => void;
  className?: string;
};

/** Plays two versions of one track in step, one audible at a time, so a
 * switch between them is instant and keeps the position: the usual way to
 * judge a master against the original. Both load up front; the silent one
 * follows the audible one's clock. Keys A and B switch while it has focus. */
export function AbCompare({
  a,
  b,
  durationSec,
  peaks,
  peaksB,
  labels,
  defaultSide = 'a',
  onSideChange,
  className,
}: AbCompareProps) {
  const refs = {
    a: useRef<HTMLAudioElement>(null),
    b: useRef<HTMLAudioElement>(null),
  };
  const [side, setSide] = useState<AbSide>(defaultSide);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const sideRef = useRef(side);
  sideRef.current = side;
  const sharedScale = Math.max(1, ...(peaks ?? []), ...(peaksB ?? []));

  const audible = () => refs[sideRef.current].current;
  const silent = () => refs[sideRef.current === 'a' ? 'b' : 'a'].current;

  useEffect(() => {
    const on = refs[side].current;
    const off = refs[side === 'a' ? 'b' : 'a'].current;
    if (on) {
      on.muted = false;
    }
    if (off) {
      off.muted = true;
    }
  });

  const choose = (next: AbSide) => {
    if (next === sideRef.current) {
      return;
    }
    const from = audible();
    const to = refs[next].current;
    if (from && to) {
      to.currentTime = from.currentTime;
    }
    sideRef.current = next;
    setSide(next);
    onSideChange?.(next);
  };

  const toggle = () => {
    const on = audible();
    const off = silent();
    if (!on || !off) {
      return;
    }
    if (playing) {
      on.pause();
      off.pause();
      setPlaying(false);
      return;
    }
    off.currentTime = on.currentTime;
    void Promise.all([on.play(), off.play()]).catch(() => {
      on.pause();
      off.pause();
      setPlaying(false);
    });
    setPlaying(true);
  };

  const seek = (fraction: number) => {
    const time = fraction * durationSec;
    for (const ref of [refs.a, refs.b]) {
      if (ref.current) {
        ref.current.currentTime = time;
      }
    }
    setProgress(fraction);
  };

  const onTimeUpdate = (from: AbSide) => () => {
    if (from !== sideRef.current) {
      return;
    }
    const on = audible();
    const off = silent();
    if (!on) {
      return;
    }
    if (off && Math.abs(off.currentTime - on.currentTime) > 0.08) {
      off.currentTime = on.currentTime;
    }
    setProgress(durationSec > 0 ? on.currentTime / durationSec : 0);
  };

  const onEnded = () => {
    refs.a.current?.pause();
    refs.b.current?.pause();
    setPlaying(false);
  };

  const panel = (id: AbSide, source: AbCompareSource) => {
    const active = side === id;
    return (
      <Button
        key={id}
        role="radio"
        aria-checked={active}
        variant="text"
        data-testid={`ab-compare-${id}`}
        onClick={() => choose(id)}
        className={cn(
          'border-border flex h-auto min-w-0 flex-1 flex-col items-start gap-1 rounded-md border p-3 text-left whitespace-normal',
          active && 'bg-primary/15 inset-ring-primary inset-ring',
        )}
      >
        <span className="flex w-full items-center gap-2">
          <span
            aria-hidden
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-sm border text-xs font-bold uppercase',
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border',
            )}
          >
            {id}
          </span>
          <span className="truncate font-semibold">{source.label}</span>
          {active && playing ? (
            <span className="text-primary ml-auto text-xs">
              {labels.listening}
            </span>
          ) : null}
        </span>
        {source.description ? (
          <span className="text-foreground-secondary text-xs">
            {source.description}
          </span>
        ) : null}
      </Button>
    );
  };

  return (
    <div
      data-testid="ab-compare"
      className={cn('flex flex-col gap-3', className)}
      onKeyDown={(event) => {
        const key = event.key.toLowerCase();
        if (
          (key === 'a' || key === 'b') &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey
        ) {
          event.preventDefault();
          choose(key);
        }
      }}
    >
      <div
        role="radiogroup"
        aria-label={labels.compare}
        className="flex flex-col gap-2 sm:flex-row"
      >
        {panel('a', a)}
        {panel('b', b)}
      </div>
      <div className="flex items-center gap-3">
        <Button
          size="icon"
          variant="default"
          aria-label={playing ? labels.pause : labels.play}
          data-testid="ab-compare-play"
          onClick={toggle}
        >
          {playing ? (
            <PauseIcon size={18} aria-hidden />
          ) : (
            <PlayIcon size={18} aria-hidden />
          )}
        </Button>
        {peaksB?.length ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {(['a', 'b'] as const).map((id) => (
              <div
                key={id}
                data-testid={`ab-compare-wave-${id}`}
                data-active={side === id || undefined}
                className={cn(
                  'flex items-center gap-2 transition-opacity',
                  side !== id && 'opacity-45',
                )}
              >
                <span
                  aria-hidden
                  className="w-3 shrink-0 text-xs font-bold uppercase"
                >
                  {id}
                </span>
                <Waveform
                  className="min-w-0 flex-1"
                  peaks={id === 'a' ? peaks : peaksB}
                  peakScale={sharedScale}
                  durationSec={durationSec}
                  progress={progress}
                  onSeek={seek}
                  height={40}
                  reflection={false}
                />
              </div>
            ))}
          </div>
        ) : (
          <Waveform
            className="min-w-0 flex-1"
            peaks={peaks}
            durationSec={durationSec}
            progress={progress}
            onSeek={seek}
            height={56}
            reflection={false}
          />
        )}
      </div>
      <audio
        ref={refs.a}
        src={a.src}
        preload="auto"
        onTimeUpdate={onTimeUpdate('a')}
        onEnded={onEnded}
        data-testid="ab-compare-audio-a"
        className="hidden"
      />
      <audio
        ref={refs.b}
        src={b.src}
        preload="auto"
        muted
        onTimeUpdate={onTimeUpdate('b')}
        onEnded={onEnded}
        data-testid="ab-compare-audio-b"
        className="hidden"
      />
    </div>
  );
}
