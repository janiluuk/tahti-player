import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hasPeaks, peaksKey, peaksToWaveSurfer } from './peaks';
import { Waveform } from './Waveform';

type Handler = (...args: unknown[]) => void;

const instances: Array<{
  options: Record<string, unknown>;
  handlers: Record<string, Handler>;
  load: ReturnType<typeof vi.fn>;
  setTime: ReturnType<typeof vi.fn>;
  setOptions: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
  renderer: { renderProgress: ReturnType<typeof vi.fn> };
}> = [];

vi.mock('wavesurfer.js', () => ({
  default: {
    create: vi.fn((options: Record<string, unknown>) => {
      const handlers: Record<string, Handler> = {};
      const instance = {
        options,
        handlers,
        on: vi.fn((event: string, handler: Handler) => {
          handlers[event] = handler;
          return vi.fn();
        }),
        destroy: vi.fn(),
        load: vi.fn(),
        setTime: vi.fn(),
        setOptions: vi.fn((next: Record<string, unknown>) => {
          Object.assign(options, next);
        }),
        getCurrentTime: vi.fn(() => 0),
        getDuration: vi.fn(() => 12),
        exportPeaks: vi.fn(() => [[0, 0.8, 0.2]]),
        renderer: { renderProgress: vi.fn() },
      };
      instances.push(instance);
      return instance;
    }),
  },
}));

const hoverCreate = vi.fn((options: Record<string, unknown>) => ({
  hover: true,
  options,
}));

vi.mock('wavesurfer.js/dist/plugins/hover.esm.js', () => ({
  default: { create: hoverCreate },
}));

beforeEach(() => {
  instances.length = 0;
  hoverCreate.mockClear();
});

describe('peaksToWaveSurfer', () => {
  it('maps 0..255 buckets to non-negative 0..1 magnitudes', () => {
    const [channel] = peaksToWaveSurfer([0, 128, 255]);
    expect(channel?.[0]).toBe(0);
    expect(channel?.[1]).toBeCloseTo(0.5, 1);
    expect(channel?.[2]).toBe(1);
  });

  it('handles long arrays without spreading them', () => {
    const long = Array.from({ length: 300_000 }, (_, i) => i % 256);
    expect(peaksToWaveSurfer(long)[0]).toHaveLength(300_000);
  });

  it('treats empty peaks as empty', () => {
    expect(hasPeaks([])).toBe(false);
    expect(peaksToWaveSurfer([])).toEqual([[]]);
  });

  it('keys peaks by content, not identity', () => {
    expect(peaksKey([1, 2, 3])).toBe(peaksKey([1, 2, 3]));
    expect(peaksKey([1, 2, 3])).not.toBe(peaksKey([3, 2, 1]));
    expect(peaksKey(null)).toBe('empty');
  });
});

describe('Waveform', () => {
  it('renders a peaks container', async () => {
    render(<Waveform peaks={[10, 200, 40]} durationSec={12} />);
    expect(
      await screen.findByRole('img', { name: 'Waveform' }),
    ).toHaveAttribute('data-waveform', 'peaks');
  });

  it('never calls load and always passes peaks when bound to media without peaks', async () => {
    const media = document.createElement('audio');
    render(<Waveform peaks={null} durationSec={30} media={media} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    const [ws] = instances;
    expect(ws!.load).not.toHaveBeenCalled();
    expect(ws!.options.peaks).toBeTruthy();
    expect(ws!.options.duration).toBe(30);
    expect(ws!.options.normalize).toBe(false);
  });

  it('does not re-create for an equal peaks array or a new height', async () => {
    const { rerender } = render(
      <Waveform peaks={[1, 2, 3]} durationSec={10} height={60} />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    rerender(<Waveform peaks={[1, 2, 3]} durationSec={10} height={80} />);
    expect(instances).toHaveLength(1);
    expect(instances[0]!.setOptions).toHaveBeenCalledWith({ height: 80 });
  });

  it('draws bold bars with a reflection through renderFunction', async () => {
    render(<Waveform peaks={[10, 200, 40]} durationSec={12} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.renderFunction).toBeTypeOf('function');
  });

  it('falls back to wavesurfer bars when bold and reflection are off', async () => {
    render(
      <Waveform
        peaks={[10, 200, 40]}
        durationSec={12}
        bold={false}
        reflection={false}
      />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.renderFunction).toBeUndefined();
  });

  it('colours played and unplayed bars from the cover tint', async () => {
    render(
      <Waveform
        peaks={[10, 200, 40]}
        durationSec={12}
        tintRgb={[200, 60, 40]}
      />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.progressColor).toMatch(/^hsl\(/);
    expect(instances[0]!.options.waveColor).toMatch(/^hsl\(/);
    expect(instances[0]!.options.cursorColor).toMatch(/^hsl\(/);
    expect(instances[0]!.options.progressColor).not.toBe(
      instances[0]!.options.waveColor,
    );
    expect(instances[0]!.options.cursorWidth).toBe(0);
  });

  it('hides the playhead at the start and shows a counter-colour one while playing', async () => {
    const { rerender } = render(
      <Waveform
        peaks={[10, 200, 40]}
        durationSec={12}
        progress={0}
        tintRgb={[200, 60, 40]}
      />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.cursorWidth).toBe(0);
    rerender(
      <Waveform
        peaks={[10, 200, 40]}
        durationSec={12}
        progress={0.4}
        tintRgb={[200, 60, 40]}
      />,
    );
    await vi.waitFor(() =>
      expect(instances[0]!.setOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          cursorWidth: 2,
          cursorColor: expect.stringMatching(/^hsl\(/),
        }),
      ),
    );
  });

  it('lets explicit colours win over the cover tint', async () => {
    render(
      <Waveform
        peaks={[10, 200, 40]}
        durationSec={12}
        tintRgb={[200, 60, 40]}
        waveColor="#111111"
        progressColor="#eeeeee"
      />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.waveColor).toBe('#111111');
    expect(instances[0]!.options.progressColor).toBe('#eeeeee');
  });

  it('recolours without re-creating when the cover changes', async () => {
    const { rerender } = render(
      <Waveform peaks={[1, 2, 3]} durationSec={10} tintRgb={[200, 60, 40]} />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    rerender(
      <Waveform peaks={[1, 2, 3]} durationSec={10} tintRgb={[40, 90, 200]} />,
    );
    expect(instances).toHaveLength(1);
    await vi.waitFor(() =>
      expect(instances[0]!.setOptions).toHaveBeenCalledWith(
        expect.objectContaining({
          progressColor: expect.stringMatching(/^hsl\(2\d\d /),
        }),
      ),
    );
  });

  it('paints the played part from progress when there is no media', async () => {
    const { rerender } = render(
      <Waveform peaks={[1, 2, 3]} durationSec={10} progress={0.25} />,
    );
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.renderer.renderProgress).toHaveBeenLastCalledWith(
      0.25,
    );
    rerender(<Waveform peaks={[1, 2, 3]} durationSec={10} progress={0.6} />);
    expect(instances[0]!.renderer.renderProgress).toHaveBeenLastCalledWith(0.6);
  });

  it('seeks from the keyboard as a slider', async () => {
    const onSeek = vi.fn();
    render(
      <Waveform
        peaks={[1, 2, 3]}
        durationSec={100}
        progress={0.5}
        onSeek={onSeek}
        aria-valuetext="0:50 of 1:40"
      />,
    );
    const slider = await screen.findByRole('slider', { name: 'Waveform' });
    expect(slider).toHaveAttribute('aria-valuenow', '50');
    expect(slider).toHaveAttribute('aria-valuetext', '0:50 of 1:40');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenLastCalledWith(0.55);
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(onSeek).toHaveBeenLastCalledWith(0);
  });

  it('draws known peaks without a loading state and recolours on theme change', async () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    render(<Waveform peaks={[1, 2, 3]} durationSec={10} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    const ws = instances[0]!;
    const el = screen.getByRole('img');
    expect(el).toHaveAttribute('data-state', 'ready');
    document.documentElement.setAttribute('data-theme', 'dark');
    await vi.waitFor(() =>
      expect(ws.setOptions).toHaveBeenCalledWith(
        expect.objectContaining({ progressColor: expect.any(String) }),
      ),
    );
    document.documentElement.removeAttribute('data-theme');
  });

  it('shows a hover time only when the waveform can seek', async () => {
    render(<Waveform peaks={[1, 2, 3]} durationSec={10} onSeek={vi.fn()} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.plugins).toHaveLength(1);
    const options = hoverCreate.mock.calls[0]![0] as {
      formatTimeCallback: (seconds: number) => string;
      lineColor: string;
    };
    expect(options.formatTimeCallback(65.7)).toBe('1:05');
    expect(options.lineColor).toBe('var(--color-foreground)');

    instances.length = 0;
    render(<Waveform peaks={[1, 2, 3]} durationSec={10} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.plugins).toEqual([]);
  });
});

describe('waveform without stored peaks', () => {
  it('draws calm placeholder bars without fetching audio', async () => {
    render(<Waveform peaks={null} durationSec={12} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.options.url).toBeUndefined();
    expect(instances[0]!.options.peaks).toBeTruthy();
    const el = screen.getByRole('img');
    expect(el).toHaveAttribute('data-waveform', 'empty');
    expect(el).toHaveAttribute('data-state', 'ready');
  });

  it('never shows a loading state when the duration is unknown', () => {
    render(<Waveform peaks={null} durationSec={0} />);
    expect(screen.getByRole('img')).toHaveAttribute('data-state', 'ready');
    expect(instances).toHaveLength(0);
  });

  it('reports a drawing failure as an error, not a loading state', async () => {
    render(<Waveform peaks={[1, 2]} durationSec={12} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    act(() => instances[0]!.handlers.error!(new Error('Unavailable')));
    expect(screen.getByRole('img')).toHaveAttribute('data-state', 'error');
  });

  it('starts at the given progress once drawn', async () => {
    render(<Waveform peaks={[1, 2, 3]} durationSec={100} progress={0.25} />);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0]!.setTime).toHaveBeenCalledWith(25);
  });
});

it('enables waveform seeking when a listing track starts playing', async () => {
  const { rerender } = render(
    <Waveform peaks={[0, 200, 40]} durationSec={12} />,
  );
  await vi.waitFor(() => expect(instances).toHaveLength(1));
  expect(instances[0]!.options.interact).toBe(false);
  rerender(<Waveform peaks={[0, 200, 40]} durationSec={12} onSeek={vi.fn()} />);
  await vi.waitFor(() => expect(instances).toHaveLength(2));
  expect(instances[1]!.options.interact).toBe(true);
});

describe('Waveform audio level', () => {
  it('swells the bars with the level around the baseline and settles back when it stops', async () => {
    const frames: FrameRequestCallback[] = [];
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
      });
    const runFrames = (n: number) => {
      for (let i = 0; i < n; i += 1) {
        frames.shift()?.(0);
      }
    };
    const level = vi.fn(() => 1);
    const { rerender } = render(
      <Waveform peaks={[10, 200, 40]} durationSec={12} level={level} />,
    );
    const wave = await screen.findByRole('img', { name: 'Waveform' });
    expect(wave.dataset.audioReactive).toBe('true');
    const host = document.createElement('div');
    wave.prepend(host);
    act(() => runFrames(30));
    expect(level).toHaveBeenCalled();
    const scale = Number(/scaleY\(([\d.]+)\)/.exec(host.style.transform)?.[1]);
    expect(scale).toBeGreaterThan(1.1);
    expect(scale).toBeLessThanOrEqual(1.12);
    expect(host.style.transformOrigin).toBe('center 70%');

    rerender(<Waveform peaks={[10, 200, 40]} durationSec={12} />);
    expect(wave.dataset.audioReactive).toBeUndefined();
    expect(host.style.transform).toBe('');
    raf.mockRestore();
  });
});
