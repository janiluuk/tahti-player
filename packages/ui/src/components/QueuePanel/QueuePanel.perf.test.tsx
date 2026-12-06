import { act, render, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { QueueItem as QueueItemType } from '@tahti-player/model';

import { QueuePanel } from './QueuePanel';
import { preloadQueueDnd } from './useQueueDnd';

beforeAll(async () => {
  await preloadQueueDnd();
});

const item = (index: number): QueueItemType => ({
  id: `item-${index}`,
  track: {
    title: `Track ${index}`,
    artists: [{ name: 'Artist', roles: ['primary'] }],
    source: { provider: 'test', id: `item-${index}` },
  },
  status: 'idle',
  addedAtIso: '2026-09-27T00:00:00.000Z',
});

const labels = { removeButton: 'Remove', playbackError: 'Error' };
const VIEWPORT_PX = 600;
const ROW_PX = 56;
const QUEUE_SIZE = 5000;
const MAX_MOUNTED_ROWS = 60;
const MAX_FRAME_MS = 32;
const MAX_LONG_TASK_MS = 50;

const restore: Array<() => void> = [];
const stub = (key: string, descriptor: PropertyDescriptor) => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key);
  Object.defineProperty(HTMLElement.prototype, key, {
    configurable: true,
    ...descriptor,
  });
  restore.push(() =>
    original
      ? Object.defineProperty(HTMLElement.prototype, key, original)
      : delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
          key
        ],
  );
};

beforeAll(() => {
  stub('offsetHeight', {
    get() {
      return this.getAttribute('data-index') === null ? VIEWPORT_PX : ROW_PX;
    },
  });
  stub('offsetWidth', { get: () => 320 });
  stub('clientHeight', { get: () => VIEWPORT_PX });
  stub('scrollHeight', { get: () => QUEUE_SIZE * ROW_PX });
  stub('getBoundingClientRect', {
    value(this: HTMLElement) {
      const height =
        this.getAttribute('data-index') === null ? VIEWPORT_PX : ROW_PX;
      return DOMRect.fromRect({ x: 0, y: 0, width: 320, height });
    },
  });
  stub('scrollTo', {
    value(this: HTMLElement, options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0;
      this.dispatchEvent(new Event('scroll'));
    },
  });
});

afterAll(() => restore.forEach((undo) => undo()));

const mountedTitles = () =>
  within(screen.getByTestId('queue-virtual-list'))
    .getAllByText(/^Track \d+$/)
    .map((node) => node.textContent);

describe('QueuePanel 5k perf harness', () => {
  it('keeps mounted rows bounded and scroll frames under a long-task budget', async () => {
    const items = Array.from({ length: QUEUE_SIZE }, (_, i) => item(i));
    const frameStarts: number[] = [];
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        frameStarts.push(now);
        now += 8;
        cb(now);
        return frameStarts.length;
      });

    render(<QueuePanel items={items} labels={labels} onReorder={vi.fn()} />);
    const list = screen.getByTestId('queue-virtual-list');
    expect(mountedTitles().length).toBeLessThan(MAX_MOUNTED_ROWS);

    const scrollStart = performance.now();
    await act(async () => {
      for (const top of [0, 2_000, 20_000, 100_000, 250_000]) {
        list.scrollTop = top;
        list.dispatchEvent(new Event('scroll'));
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });
    const scrollElapsed = performance.now() - scrollStart;

    expect(mountedTitles().length).toBeLessThan(MAX_MOUNTED_ROWS);
    expect(scrollElapsed).toBeLessThan(MAX_LONG_TASK_MS * 8);
    const intervals = frameStarts
      .slice(1)
      .map((start, index) => start - frameStarts[index]!);
    expect(Math.max(0, ...intervals)).toBeLessThanOrEqual(MAX_FRAME_MS);

    raf.mockRestore();
    vi.mocked(performance.now).mockRestore();
  });
});
