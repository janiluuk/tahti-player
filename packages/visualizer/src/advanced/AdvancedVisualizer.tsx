import { Maximize2, Minimize2, Target, Zap } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import {
  getAnalyser,
  getEngineCtx,
  hasExternalAnalyser,
  isExternalPlaybackActive,
  samplePeakAndRMS,
} from '@tahti-player/audio-core';

import { fitCanvas } from '../canvasScale';
import { createFrameBudget } from '../frameBudget';
import { ADVANCED_MODES, type AdvancedMode } from '../modes';
import { createRenderGate } from '../renderGate';
import { QuantumLatticeView } from './QuantumLatticeView';

export type { AdvancedMode };

const OVERLAY_RESERVE_HEIGHT = 18;

function fillSyntheticPlaybackFreq(buf: Uint8Array, nowMs: number): void {
  const t = nowMs / 1000;
  const len = buf.length;
  for (let i = 0; i < len; i += 1) {
    const ratio = i / Math.max(1, len);
    const falloff = Math.pow(1 - ratio, 1.35);
    const slow = 0.5 + 0.5 * Math.sin(t * 1.15 + ratio * 9.5);
    const mid = 0.5 + 0.5 * Math.sin(t * 2.7 + ratio * 19.0);
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.65);
    const v = (0.36 * slow + 0.28 * mid + 0.16 * pulse) * falloff;
    buf[i] = Math.max(0, Math.min(255, Math.round(v * 175)));
  }
}

function fillSyntheticPlaybackTime(buf: Uint8Array, nowMs: number): void {
  const t = nowMs / 1000;
  const len = buf.length;
  const env = 0.22 + 0.14 * Math.sin(t * 1.4);
  for (let i = 0; i < len; i += 1) {
    const x = (i / Math.max(1, len)) * Math.PI * 6;
    const wave =
      Math.sin(x + t * 5.2) * 0.6 + Math.sin(x * 2.3 - t * 3.1) * 0.4;
    buf[i] = Math.max(0, Math.min(255, Math.round(128 + wave * env * 127)));
  }
}

const formatDb = (db: number): string => {
  if (!Number.isFinite(db)) {
    return '−∞';
  }
  return `${db >= 0 ? '+' : ''}${db.toFixed(1)}`;
};

export type AdvancedVisualizerProps = {
  mode?: AdvancedMode;
  onModeChange?: (m: AdvancedMode) => void;
  className?: string;
  suspended?: boolean;
  /** O/S/R/Q chip column. Hide when a parent (e.g. VisualizerHost) already picks mode. */
  showModeButtons?: boolean;
  /** Bottom kHz / RMS / PEAK strip with the fullscreen toggle. Hide where
   * the visualizer sits under other content and cannot be clicked. */
  showStatusBar?: boolean;
  still?: boolean;
  lowPower?: boolean;
};

const LOW_POWER_MAX_FPS = 30;

export const AdvancedVisualizer: React.FC<AdvancedVisualizerProps> = ({
  mode: modeProp,
  onModeChange,
  className,
  suspended,
  showModeButtons = true,
  showStatusBar = true,
  still = false,
  lowPower = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef({ suspended, still, lowPower });
  liveRef.current = { suspended, still, lowPower };
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const wakeRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!still) {
      wakeRef.current?.();
    }
  }, [still]);
  const [modeState, setModeState] = useState<AdvancedMode>('christmas');
  const mode = modeProp ?? modeState;
  const setMode = (m: AdvancedMode) => {
    setModeState(m);
    onModeChange?.(m);
  };
  const [peakDb, setPeakDb] = useState(-Infinity);
  const [rmsDb, setRmsDb] = useState(-Infinity);
  const [ctxInfo, setCtxInfo] = useState<{ sr: number; fft: number }>({
    sr: 44100,
    fft: 2048,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Track whether THIS instance's wrapper is the fullscreen element. The
  // component mounts in several hosts at once, so the state must compare
  // against the instance's own ref rather than a global boolean.
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Resize the canvas to its container, accounting for device pixel ratio and
  // the shell's CSS zoom. No inline style is written: `inset-0 w-full h-full`
  // already stretches the canvas, and a rect-derived width would land in the
  // zoomed subtree a second time and shrink the scope inside its own frame.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapperRef.current;
    if (!canvas || !wrap) {
      return;
    }
    const resize = () => {
      fitCanvas(canvas, wrap, { maxDpr: 2 });
      wakeRef.current?.();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) {
      return;
    }
    let analyser = getAnalyser();
    let engineCtx = getEngineCtx();
    setCtxInfo({ sr: engineCtx.sampleRate, fft: analyser.fftSize });

    let timeBuf = new Uint8Array(analyser.fftSize);
    let freqBuf = new Uint8Array(analyser.frequencyBinCount);
    let hudCounter = 0;
    const gate = createRenderGate(canvas);
    let drawnWidth = canvas.width;
    let drawnHeight = canvas.height;
    const budget = createFrameBudget({
      still: () => liveRef.current.still,
      maxFps: () => (liveRef.current.lowPower ? LOW_POWER_MAX_FPS : undefined),
    });

    const readFreq = (nowMs: number) => {
      if (isExternalPlaybackActive() && !hasExternalAnalyser()) {
        fillSyntheticPlaybackFreq(freqBuf, nowMs);
        return;
      }
      analyser.getByteFrequencyData(freqBuf);
    };

    const readTime = (nowMs: number) => {
      if (isExternalPlaybackActive() && !hasExternalAnalyser()) {
        fillSyntheticPlaybackTime(timeBuf, nowMs);
        return;
      }
      analyser.getByteTimeDomainData(timeBuf);
    };

    const render = () => {
      rafRef.current = requestAnimationFrame(render);
      if (liveRef.current.suspended || !gate.visible()) {
        return;
      }
      if (
        gate.resumed() ||
        canvas.width !== drawnWidth ||
        canvas.height !== drawnHeight
      ) {
        drawnWidth = canvas.width;
        drawnHeight = canvas.height;
        budget.invalidate();
      }
      if (budget.held()) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
        return;
      }
      if (!budget.shouldDraw(performance.now())) {
        return;
      }
      const nextAnalyser = getAnalyser();
      if (nextAnalyser !== analyser) {
        analyser = nextAnalyser;
        engineCtx = getEngineCtx();
        timeBuf = new Uint8Array(analyser.fftSize);
        freqBuf = new Uint8Array(analyser.frequencyBinCount);
        setCtxInfo({ sr: engineCtx.sampleRate, fft: analyser.fftSize });
      }
      const nowMs = performance.now();
      const w = canvas.width;
      const h = canvas.height;

      ctx2d.clearRect(0, 0, w, h);

      if (mode === 'oscilloscope') {
        readTime(nowMs);
        ctx2d.lineWidth = 1.5;
        ctx2d.strokeStyle = '#8b5cf6';
        ctx2d.shadowBlur = 8;
        ctx2d.shadowColor = '#8b5cf6';
        ctx2d.beginPath();
        const step = w / timeBuf.length;
        for (let i = 0; i < timeBuf.length; i += 1) {
          const v = (timeBuf[i] - 128) / 128;
          const x = i * step;
          const y = h / 2 + v * (h / 2 - 4);
          if (i === 0) {
            ctx2d.moveTo(x, y);
          } else {
            ctx2d.lineTo(x, y);
          }
        }
        ctx2d.stroke();
        ctx2d.shadowBlur = 0;
      } else if (mode === 'spectrum') {
        readFreq(nowMs);
        const usableBins = Math.min(
          freqBuf.length,
          Math.floor(freqBuf.length * 0.6),
        );
        const barCount = Math.min(96, usableBins);
        const barWidth = w / barCount;
        const floor = h - OVERLAY_RESERVE_HEIGHT;
        for (let i = 0; i < barCount; i += 1) {
          const t = i / barCount;
          const binIdx = Math.floor(Math.pow(t, 1.6) * (usableBins - 1));
          const mag = freqBuf[binIdx] / 255;
          const barH = Math.max(1, mag * (floor - 4));
          const x = i * barWidth;
          const grad = ctx2d.createLinearGradient(0, floor, 0, floor - barH);
          grad.addColorStop(0, '#7c3aed');
          grad.addColorStop(1, '#c4b5fd');
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(
            x + 0.5,
            floor - barH,
            Math.max(1, barWidth - 1),
            barH,
          );
        }
      } else if (mode === 'radial') {
        readFreq(nowMs);
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.18;
        const segs = Math.min(180, freqBuf.length);
        ctx2d.strokeStyle = '#a78bfa';
        ctx2d.lineWidth = 1;
        ctx2d.shadowBlur = 6;
        ctx2d.shadowColor = '#8b5cf6';
        ctx2d.beginPath();
        for (let i = 0; i <= segs; i += 1) {
          const t = i / segs;
          const binIdx = Math.floor(Math.pow(t, 1.4) * (freqBuf.length - 1));
          const mag = freqBuf[binIdx] / 255;
          const r = baseR + mag * (Math.min(w, h) * 0.32);
          const ang = (i / segs) * Math.PI * 2;
          const x = cx + Math.cos(ang) * r;
          const y = cy + Math.sin(ang) * r;
          if (i === 0) {
            ctx2d.moveTo(x, y);
          } else {
            ctx2d.lineTo(x, y);
          }
        }
        ctx2d.closePath();
        ctx2d.stroke();
        ctx2d.shadowBlur = 0;
      } else if (mode === 'mirror') {
        readFreq(nowMs);
        const usableBins = Math.floor(freqBuf.length * 0.6);
        const barCount = Math.min(64, usableBins);
        const barWidth = w / (barCount * 2);
        const cy = (h - OVERLAY_RESERVE_HEIGHT) / 2;
        const grad = ctx2d.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#22d3ee');
        grad.addColorStop(0.5, '#a78bfa');
        grad.addColorStop(1, '#22d3ee');
        ctx2d.fillStyle = grad;
        for (let i = 0; i < barCount; i += 1) {
          const t = i / barCount;
          const binIdx = Math.floor(Math.pow(t, 1.6) * (usableBins - 1));
          const mag = freqBuf[binIdx] / 255;
          const half = Math.max(1, mag * (cy - 4));
          const bw = Math.max(1, barWidth - 1);
          const right = w / 2 + i * barWidth;
          const left = w / 2 - (i + 1) * barWidth;
          ctx2d.fillRect(right + 0.5, cy - half, bw, half * 2);
          ctx2d.fillRect(left + 0.5, cy - half, bw, half * 2);
        }
      } else if (mode === 'rings') {
        readFreq(nowMs);
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.min(w, h) * 0.46;
        const ringCount = 6;
        const usableBins = Math.floor(freqBuf.length * 0.6);
        ctx2d.lineWidth = Math.max(1.5, Math.min(w, h) * 0.008);
        for (let i = 0; i < ringCount; i += 1) {
          const from = Math.floor((i / ringCount) * usableBins);
          const to = Math.max(
            from + 1,
            Math.floor(((i + 1) / ringCount) * usableBins),
          );
          let sum = 0;
          for (let b = from; b < to; b += 1) {
            sum += freqBuf[b];
          }
          const mag = sum / (to - from) / 255;
          const r = maxR * ((i + 1) / ringCount) * (0.75 + mag * 0.35);
          const color = i % 2 ? '#a78bfa' : '#22d3ee';
          ctx2d.strokeStyle = color;
          ctx2d.globalAlpha = 0.35 + mag * 0.65;
          ctx2d.shadowBlur = 4 + mag * 14;
          ctx2d.shadowColor = color;
          ctx2d.beginPath();
          ctx2d.arc(cx, cy, r, 0, Math.PI * 2);
          ctx2d.stroke();
        }
        ctx2d.globalAlpha = 1;
        ctx2d.shadowBlur = 0;
      } else if (mode === 'dots') {
        readFreq(nowMs);
        const usableBins = Math.floor(freqBuf.length * 0.6);
        const cols = 40;
        const rows = 18;
        const floor = h - OVERLAY_RESERVE_HEIGHT;
        const cellW = w / cols;
        const cellH = (floor - 4) / rows;
        const radius = Math.max(1, Math.min(cellW, cellH) * 0.32);
        for (let c = 0; c < cols; c += 1) {
          const binIdx = Math.floor(Math.pow(c / cols, 1.6) * (usableBins - 1));
          const lit = Math.round((freqBuf[binIdx] / 255) * rows);
          for (let r = 0; r < rows; r += 1) {
            const on = r < lit;
            ctx2d.fillStyle = on
              ? r > rows * 0.75
                ? '#f472b6'
                : r > rows * 0.4
                  ? '#a78bfa'
                  : '#22d3ee'
              : 'rgba(167,139,250,0.14)';
            ctx2d.beginPath();
            ctx2d.arc(
              c * cellW + cellW / 2,
              floor - r * cellH - cellH / 2,
              radius,
              0,
              Math.PI * 2,
            );
            ctx2d.fill();
          }
        }
      } else if (mode === 'sunburst') {
        readFreq(nowMs);
        const cx = w / 2;
        const cy = h / 2;
        const usableBins = Math.floor(freqBuf.length * 0.6);
        const rays = 96;
        const baseR = Math.min(w, h) * 0.14;
        const reach = Math.min(w, h) * 0.34;
        const spin = (performance.now() / 14000) % (Math.PI * 2);
        ctx2d.lineWidth = Math.max(1.5, Math.min(w, h) * 0.006);
        ctx2d.lineCap = 'round';
        for (let i = 0; i < rays; i += 1) {
          const t = i / rays;
          const mirrored = t < 0.5 ? t * 2 : (1 - t) * 2;
          const binIdx = Math.floor(Math.pow(mirrored, 1.5) * (usableBins - 1));
          const mag = freqBuf[binIdx] / 255;
          const ang = t * Math.PI * 2 + spin;
          const inner = baseR;
          const outer = baseR + 2 + mag * reach;
          ctx2d.strokeStyle = `hsl(${190 + mirrored * 120} 85% ${55 + mag * 20}%)`;
          ctx2d.beginPath();
          ctx2d.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
          ctx2d.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
          ctx2d.stroke();
        }
        ctx2d.lineCap = 'butt';
      } else if (mode === 'christmas') {
        readFreq(nowMs);
        readTime(nowMs);
        const t = nowMs / 1000;
        const usableBins = Math.max(1, Math.floor(freqBuf.length * 0.6));
        let bassSum = 0;
        const bassBins = Math.max(1, Math.floor(usableBins * 0.14));
        for (let i = 0; i < bassBins; i += 1) {
          bassSum += freqBuf[i];
        }
        const bass = bassSum / (bassBins * 255);
        let highSum = 0;
        const highStart = Math.floor(usableBins * 0.55);
        for (let i = highStart; i < usableBins; i += 1) {
          highSum += freqBuf[i];
        }
        const highs = highSum / (Math.max(1, usableBins - highStart) * 255);

        const bg = ctx2d.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#071712');
        bg.addColorStop(0.55, '#0d261d');
        bg.addColorStop(1, '#1c0c13');
        ctx2d.fillStyle = bg;
        ctx2d.fillRect(0, 0, w, h);

        const glow = ctx2d.createRadialGradient(
          w * 0.5,
          h * 0.36,
          Math.min(w, h) * 0.04,
          w * 0.5,
          h * 0.36,
          Math.max(w, h) * (0.45 + bass * 0.22),
        );
        glow.addColorStop(0, `rgba(246, 200, 95, ${0.14 + bass * 0.18})`);
        glow.addColorStop(0.45, `rgba(186, 42, 62, ${0.08 + bass * 0.1})`);
        glow.addColorStop(1, 'rgba(7, 23, 18, 0)');
        ctx2d.fillStyle = glow;
        ctx2d.fillRect(0, 0, w, h);

        const ribbons = [
          {
            color: 'rgba(246, 204, 108, 0.58)',
            offset: 0.42,
            amp: 0.11,
            phase: 0,
          },
          {
            color: 'rgba(210, 56, 74, 0.45)',
            offset: 0.52,
            amp: 0.09,
            phase: 1.7,
          },
          {
            color: 'rgba(84, 188, 138, 0.42)',
            offset: 0.6,
            amp: 0.08,
            phase: 3.1,
          },
        ];
        const waveStep = Math.max(1, Math.floor(timeBuf.length / 96));
        for (const ribbon of ribbons) {
          ctx2d.beginPath();
          ctx2d.strokeStyle = ribbon.color;
          ctx2d.lineWidth = Math.max(1.5, Math.min(w, h) * 0.0055);
          for (let i = 0; i <= 96; i += 1) {
            const idx = Math.min(timeBuf.length - 1, i * waveStep);
            const sample = (timeBuf[idx] - 128) / 128;
            const x = (i / 96) * w;
            const drift =
              Math.sin(t * 0.8 + i * 0.09 + ribbon.phase) * h * 0.045;
            const y =
              h * ribbon.offset +
              drift +
              sample * h * ribbon.amp * (0.7 + bass * 0.9);
            if (i === 0) {
              ctx2d.moveTo(x, y);
            } else {
              ctx2d.lineTo(x, y);
            }
          }
          ctx2d.stroke();
        }

        const orbCount = 24;
        for (let i = 0; i < orbCount; i += 1) {
          const ratio = (i + 0.5) / orbCount;
          const binIdx = Math.floor(Math.pow(ratio, 1.35) * (usableBins - 1));
          const mag = freqBuf[binIdx] / 255;
          const x = ratio * w;
          const arcY =
            h * 0.82 - Math.sin(ratio * Math.PI) * h * 0.09 - mag * h * 0.24;
          const r = Math.max(2.5, Math.min(w, h) * (0.009 + mag * 0.022));
          const palette =
            i % 3 === 0
              ? `rgba(246, 206, 108, ${0.35 + mag * 0.6})`
              : i % 3 === 1
                ? `rgba(218, 62, 78, ${0.32 + mag * 0.62})`
                : `rgba(116, 214, 166, ${0.28 + mag * 0.58})`;
          ctx2d.fillStyle = palette;
          ctx2d.beginPath();
          ctx2d.arc(x, arcY, r, 0, Math.PI * 2);
          ctx2d.fill();
        }

        const starCount = 28;
        ctx2d.lineCap = 'round';
        for (let i = 0; i < starCount; i += 1) {
          const seed = i * 1.6180339;
          const sx =
            (((seed * 73.1) % 1) * w + Math.sin(t * 0.35 + i) * 18 + w) % w;
          const speed = 10 + (i % 5) * 6;
          const sy = ((((seed * 41.7) % 1) * h + t * speed) % (h + 24)) - 12;
          const pulse = 0.65 + 0.35 * Math.sin(t * 2.1 + i * 1.3);
          const arm = (3.5 + (i % 4) * 2.2) * (0.85 + bass * 0.55);
          const rot = t * (i % 2 === 0 ? 0.25 : -0.2) + i;
          const alpha = Math.min(0.95, 0.28 + pulse * 0.38 + highs * 0.32);
          ctx2d.strokeStyle =
            i % 4 === 0
              ? `rgba(255, 224, 140, ${alpha})`
              : `rgba(232, 246, 242, ${alpha})`;
          ctx2d.lineWidth = i % 4 === 0 ? 1.4 : 1;
          ctx2d.beginPath();
          for (let spoke = 0; spoke < 3; spoke += 1) {
            const ang = rot + (spoke * Math.PI) / 3;
            const dx = Math.cos(ang) * arm;
            const dy = Math.sin(ang) * arm;
            ctx2d.moveTo(sx - dx, sy - dy);
            ctx2d.lineTo(sx + dx, sy + dy);
          }
          ctx2d.stroke();
        }
        ctx2d.lineCap = 'butt';
      }

      hudCounter += 1;
      if (hudCounter % 5 === 0) {
        const { peakDb: pd, rmsDb: rd } = samplePeakAndRMS(getAnalyser());
        setPeakDb(pd);
        setRmsDb(rd);
      }
      budget.drew();
    };

    rafRef.current = requestAnimationFrame(render);
    wakeRef.current = () => {
      if (rafRef.current === 0) {
        rafRef.current = requestAnimationFrame(render);
      }
    };
    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      gate.dispose();
    };
  }, [mode]);

  const modeLabels: Record<AdvancedMode, string> = {
    christmas: 'X',
    oscilloscope: 'O',
    spectrum: 'S',
    radial: 'R',
    quantum: 'Q',
    mirror: 'M',
    rings: 'G',
    dots: 'D',
    sunburst: 'B',
  };
  const modeTitles: Record<AdvancedMode, string> = {
    christmas: 'Christmas',
    oscilloscope: 'Oscilloscope',
    spectrum: 'Spectrum',
    radial: 'Radial',
    quantum: 'Quantum Lattice',
    mirror: 'Mirror',
    rings: 'Rings',
    dots: 'Dot Matrix',
    sunburst: 'Sunburst',
  };

  return (
    <div
      className={
        className ??
        'border-border bg-background-secondary/40 group relative flex h-full flex-col overflow-hidden rounded-xl border'
      }
    >
      {/* Background Grid */}
      <div
        className="border-border pointer-events-none absolute inset-0 opacity-10"
        style={{
          backgroundImage: `linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />

      {/* Canvas area — fills all space above status bar */}
      <div ref={wrapperRef} className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Quantum Lattice WebGL mode overlays the 2D canvas when selected */}
        {mode === 'quantum' && (
          <QuantumLatticeView still={still} lowPower={lowPower} />
        )}

        {/* O / S / R / Q mode buttons — vertical column, top-left */}
        {showModeButtons ? (
          <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
            {ADVANCED_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                title={modeTitles[m]}
                aria-label={modeTitles[m]}
                aria-pressed={mode === m}
                className={`flex size-5 items-center justify-center rounded text-[8px] font-black transition-colors ${
                  mode === m
                    ? 'bg-primary text-primary-foreground'
                    : 'border-border bg-background/70 text-foreground-secondary hover:border-border hover:text-foreground border'
                }`}
              >
                {modeLabels[m]}
              </button>
            ))}
          </div>
        ) : null}

        {/* Bottom overlay — kHz / RMS / PEAK / LIVE + controls */}
        {showStatusBar ? (
          <div className="from-background/90 absolute right-0 bottom-0 left-0 flex h-7 items-center gap-2.5 bg-linear-to-t to-transparent px-2.5">
            <span className="text-foreground-secondary font-mono text-[9px] uppercase tabular-nums">
              {(ctxInfo.sr / 1000).toFixed(1)} kHz · {ctxInfo.fft}
            </span>

            <div className="bg-border h-3 w-px" />

            <div className="flex items-center gap-1">
              <Zap className="text-primary h-3 w-3 shrink-0" aria-hidden />
              <span className="text-foreground-secondary font-mono text-[9px] tabular-nums">
                RMS {formatDb(rmsDb)} dB
              </span>
            </div>

            <div className="bg-border h-3 w-px" />

            <div className="flex items-center gap-1">
              <Target className="text-primary h-3 w-3 shrink-0" aria-hidden />
              <span className="text-foreground-secondary font-mono text-[9px] tabular-nums">
                PEAK {formatDb(peakDb)} dB
              </span>
            </div>

            <div className="flex-1" />

            <div className="flex items-center gap-1">
              <span
                className={`font-mono text-[9px] font-black uppercase ${
                  peakDb > -60 ? 'text-primary' : 'text-foreground-secondary'
                }`}
              >
                {peakDb > -60 ? 'LIVE' : 'SILENT'}
              </span>
            </div>

            <div className="bg-border h-3 w-px" />

            <div className="flex gap-0.5">
              <button
                type="button"
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                aria-pressed={isFullscreen}
                className="text-foreground-secondary hover:bg-background-secondary hover:text-foreground rounded p-0.5 transition-colors"
                onClick={() => {
                  if (isFullscreen) {
                    void document.exitFullscreen().catch(() => {});
                  } else {
                    void wrapperRef.current
                      ?.requestFullscreen()
                      .catch(() => {});
                  }
                }}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3 w-3" />
                ) : (
                  <Maximize2 className="h-3 w-3" />
                )}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
