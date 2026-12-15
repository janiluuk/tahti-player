import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FC,
  type KeyboardEvent,
} from 'react';
import type WaveSurfer from 'wavesurfer.js';

import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils';
import { observeThemeChange, readCssVar } from '../../utils/themeChange';
import { formatTimeSeconds } from '../../utils/time';
import {
  hasPeaks,
  peaksKey,
  peaksToWaveSurfer,
  PLACEHOLDER_PEAKS,
} from './peaks';
import {
  BOLD_DRAW_OPTIONS,
  coverWaveformColors,
  drawBoldWaveform,
  isDarkSurface,
  type Rgb,
} from './waveformDraw';

export type WaveformProps = {
  peaks?: number[] | null;
  durationSec: number;
  /** Global player `<audio>` when binding progress/seek to one source. */
  media?: HTMLMediaElement | null;
  /** 0..1 progress when not using `media` (or while media is unbound). */
  progress?: number;
  onSeek?: (fraction: number) => void;
  height?: number;
  /** Cover colour: played bars take its hue and unplayed bars its opposite.
   * Omit, or pass a grey cover, to keep the theme colours. */
  tintRgb?: Rgb | null;
  /** Surface the bars sit on; `auto` follows the theme background. Use
   * `dark` on always-dark heroes. */
  tintScheme?: 'auto' | 'dark' | 'light';
  /** Explicit colours; they win over `tintRgb` and the theme. */
  waveColor?: string;
  progressColor?: string;
  /** Wider bars with a taller floor. On by default. */
  bold?: boolean;
  /** Fixed full-scale peak value, so two waveforms share one height scale.
   * Omit to stretch the loudest bar to full height. */
  peakScale?: number;
  /** Bars stand on a baseline with a faded mirror image below. On by
   * default. */
  reflection?: boolean;
  /** Live loudness, 0..1, read once a frame while set: the bars swell a
   * little with the audio around their baseline, so the shape stays
   * readable. Pass it only while this waveform's track plays. Ignored with
   * reduced motion. */
  level?: (() => number) | null;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  /** Spoken position for the seek slider, e.g. "1:05 of 3:20". */
  'aria-valuetext'?: string;
} & Omit<ComponentProps<'div'>, 'children' | 'onSeek'>;

const KEY_STEP_SEC = 5;
const PAGE_STEP_FRACTION = 0.1;

type ColorChoice = {
  tintRgb?: Rgb | null;
  tintScheme?: 'auto' | 'dark' | 'light';
  waveColor?: string;
  progressColor?: string;
};

const PLAYHEAD_HIDE_FRACTION = 0.004;

/** Most the bars grow at full loudness. */
export const LEVEL_SWELL = 0.12;
const LEVEL_SMOOTHING = 0.3;
const REFLECTION_BASELINE = '70%';

function themeColors(
  el: HTMLElement,
  choice: ColorChoice = {},
  progressFraction = 0,
) {
  const tint = choice.tintRgb
    ? coverWaveformColors(
        choice.tintRgb,
        choice.tintScheme && choice.tintScheme !== 'auto'
          ? choice.tintScheme === 'dark'
          : isDarkSurface(el),
      )
    : null;
  const showPlayhead = progressFraction > PLAYHEAD_HIDE_FRACTION;
  return {
    waveColor:
      choice.waveColor ??
      tint?.unplayed ??
      readCssVar(el, '--color-foreground-secondary', '#888'),
    progressColor:
      choice.progressColor ??
      tint?.played ??
      readCssVar(el, '--color-primary', '#6cf'),
    cursorColor: tint?.cursor ?? readCssVar(el, '--color-accent', '#f59e0b'),
    cursorWidth: showPlayhead ? 2 : 0,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

type ProgressPainter = {
  renderer?: { renderProgress?: (progress: number) => void };
};

/** Without a media element wavesurfer's `setTime` cannot resolve a duration
 * (the media duration is NaN), so it never moves the played part. Paint it
 * from the fraction directly. */
function paintProgress(ws: WaveSurfer, fraction: number) {
  (ws as unknown as ProgressPainter).renderer?.renderProgress?.(
    clamp01(fraction),
  );
}

export const Waveform: FC<WaveformProps> = ({
  peaks,
  durationSec,
  media = null,
  progress,
  onSeek,
  height = 96,
  tintRgb,
  tintScheme,
  waveColor,
  progressColor,
  bold = true,
  peakScale,
  reflection = true,
  level = null,
  className,
  style,
  'aria-label': ariaLabel = 'Waveform',
  'aria-valuetext': ariaValueText,
  onKeyDown,
  ...rest
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [failed, setFailed] = useState(false);
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;
  const peaksRef = useRef(peaks);
  peaksRef.current = peaks;
  const heightRef = useRef(height);
  heightRef.current = height;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const tintKey = tintRgb ? tintRgb.join(',') : '';
  const colorsRef = useRef<ColorChoice>({});
  colorsRef.current = { tintRgb, tintScheme, waveColor, progressColor };
  const drawRef = useRef({ bold, reflection });
  drawRef.current = { bold, reflection };

  const levelRef = useRef(level);
  levelRef.current = level;
  const reducedMotion = usePrefersReducedMotion();
  const modulated = Boolean(level) && !reducedMotion;

  const seekable = Boolean(onSeek || media);
  const key = peaksKey(peaks);

  const currentFraction = (): number => {
    if (media && durationSec > 0) {
      return clamp01(media.currentTime / durationSec);
    }
    if (progress != null && Number.isFinite(progress)) {
      return clamp01(progress);
    }
    const ws = wsRef.current;
    return ws && durationSec > 0
      ? clamp01(ws.getCurrentTime() / durationSec)
      : 0;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || durationSec <= 0) {
      return;
    }

    let cancelled = false;
    const subscriptions: (() => void)[] = [];
    const current = peaksRef.current;
    setFailed(false);

    const interactive = Boolean(onSeekRef.current || media);
    void Promise.all([
      import('wavesurfer.js'),
      interactive ? import('wavesurfer.js/dist/plugins/hover.esm.js') : null,
    ])
      .then(([{ default: WaveSurferCtor }, hoverModule]) => {
        if (cancelled || !containerRef.current) {
          return;
        }
        const root = containerRef.current;

        // Peaks + duration must always be present: without them wavesurfer
        // fetches and decodes the media `src`, and a later `load('')` would
        // strip the global player's source. Peaks come from the server only.
        const startFraction =
          media && durationSec > 0
            ? clamp01(media.currentTime / durationSec)
            : progressRef.current != null &&
                Number.isFinite(progressRef.current)
              ? clamp01(progressRef.current)
              : 0;
        const options: ConstructorParameters<typeof WaveSurferCtor>[0] = {
          container: root,
          height: heightRef.current,
          ...themeColors(root, colorsRef.current, startFraction),
          barWidth: 2,
          barGap: 1,
          barRadius: 2,
          ...(drawRef.current.bold || drawRef.current.reflection
            ? {
                renderFunction: (
                  channels: Array<ArrayLike<number>>,
                  ctx: CanvasRenderingContext2D,
                ) =>
                  drawBoldWaveform(channels, ctx, {
                    ...BOLD_DRAW_OPTIONS,
                    ...(drawRef.current.bold
                      ? {}
                      : { barWidth: 2, barGap: 1, floor: 0 }),
                    reflection: drawRef.current.reflection,
                  }),
              }
            : {}),
          normalize: hasPeaks(current) && peakScale == null,
          interact: interactive,
          dragToSeek: interactive,
          duration: durationSec,
          peaks: hasPeaks(current)
            ? peaksToWaveSurfer(current!, peakScale)
            : PLACEHOLDER_PEAKS,
          // CSS variables inherit into wavesurfer's shadow root, so the hover
          // line and label follow theme switches without re-creating.
          plugins: hoverModule
            ? [
                hoverModule.default.create({
                  lineColor: 'var(--color-foreground)',
                  lineWidth: 1,
                  labelColor: 'var(--color-foreground)',
                  labelBackground: 'var(--color-background-secondary)',
                  labelSize: '11px',
                  formatTimeCallback: (seconds: number) =>
                    formatTimeSeconds(Math.floor(seconds)),
                }),
              ]
            : [],
        };
        if (media) {
          options.media = media;
        }

        const ws = WaveSurferCtor.create(options);
        if (!media && startFraction > 0) {
          ws.setTime(startFraction * durationSec);
          paintProgress(ws, startFraction);
        }
        subscriptions.push(ws.on('error', () => setFailed(true)));
        wsRef.current = ws;

        const syncPlayhead = (fraction: number) => {
          if (!containerRef.current) {
            return;
          }
          ws.setOptions(
            themeColors(containerRef.current, colorsRef.current, fraction),
          );
        };

        subscriptions.push(
          ws.on('interaction', (time: number) => {
            const fraction = clamp01(time / (ws.getDuration() || durationSec));
            syncPlayhead(fraction);
            onSeekRef.current?.(fraction);
          }),
        );
        subscriptions.push(
          ws.on('timeupdate', (time: number) => {
            syncPlayhead(clamp01(time / (ws.getDuration() || durationSec)));
          }),
        );
        subscriptions.push(
          observeThemeChange(() => {
            if (containerRef.current) {
              ws.setOptions(
                themeColors(
                  containerRef.current,
                  colorsRef.current,
                  clamp01(
                    ws.getCurrentTime() / (ws.getDuration() || durationSec),
                  ),
                ),
              );
            }
          }),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
      for (const unsubscribe of subscriptions) {
        unsubscribe();
      }
      wsRef.current?.destroy();
      wsRef.current = null;
    };
  }, [durationSec, media, key, seekable, bold, reflection]);

  useEffect(() => {
    const ws = wsRef.current;
    if (ws && containerRef.current) {
      ws.setOptions(
        themeColors(containerRef.current, colorsRef.current, currentFraction()),
      );
    }
  }, [tintKey, tintScheme, waveColor, progressColor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!modulated || !container) {
      return;
    }
    let frame = 0;
    let smoothed = 0;
    let host: HTMLElement | null = null;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const read = levelRef.current;
      const target = read ? clamp01(read()) : 0;
      smoothed += (target - smoothed) * LEVEL_SMOOTHING;
      host = (container.firstElementChild as HTMLElement | null) ?? null;
      if (host) {
        host.style.transformOrigin = `center ${reflection ? REFLECTION_BASELINE : '50%'}`;
        host.style.transform = `scaleY(${(1 + smoothed * LEVEL_SWELL).toFixed(4)})`;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (host) {
        host.style.transform = '';
        host.style.transformOrigin = '';
      }
    };
  }, [modulated, reflection, key, durationSec, media]);

  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.options.height !== height) {
      ws.setOptions({ height });
    }
  }, [height]);

  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || media || progress == null || !Number.isFinite(progress)) {
      return;
    }
    const fraction = clamp01(progress);
    const time = fraction * durationSec;
    if (Math.abs(ws.getCurrentTime() - time) > 0.05) {
      ws.setTime(time);
    }
    paintProgress(ws, fraction);
    if (containerRef.current) {
      ws.setOptions(
        themeColors(containerRef.current, colorsRef.current, fraction),
      );
    }
  }, [progress, durationSec, media]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !seekable || durationSec <= 0) {
      return;
    }
    const step = KEY_STEP_SEC / durationSec;
    const from = currentFraction();
    const next = (() => {
      switch (event.key) {
        case 'ArrowLeft':
        case 'ArrowDown':
          return from - step;
        case 'ArrowRight':
        case 'ArrowUp':
          return from + step;
        case 'PageDown':
          return from - PAGE_STEP_FRACTION;
        case 'PageUp':
          return from + PAGE_STEP_FRACTION;
        case 'Home':
          return 0;
        case 'End':
          return 1;
        default:
          return null;
      }
    })();
    if (next == null) {
      return;
    }
    event.preventDefault();
    const fraction = clamp01(next);
    wsRef.current?.setTime(fraction * durationSec);
    onSeekRef.current?.(fraction);
  };

  const valueNow = Math.round(
    clamp01(progress != null && Number.isFinite(progress) ? progress : 0) * 100,
  );

  return (
    <div
      ref={containerRef}
      {...(seekable
        ? {
            role: 'slider',
            tabIndex: 0,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
            'aria-valuenow': valueNow,
            'aria-valuetext': ariaValueText,
          }
        : { role: 'img' })}
      aria-label={ariaLabel}
      data-waveform={hasPeaks(peaks) ? 'peaks' : 'empty'}
      data-state={failed ? 'error' : 'ready'}
      data-audio-reactive={modulated ? 'true' : undefined}
      onKeyDown={handleKeyDown}
      className={cn(
        'focus-visible:ring-primary min-h-12 w-full overflow-hidden rounded-sm outline-none focus-visible:ring-2',
        className,
      )}
      style={{ height, ...style }}
      {...rest}
    />
  );
};
