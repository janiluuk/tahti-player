import { act, cleanup, render, screen, within } from '@testing-library/react';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import type { NativeFacetGroup } from '../lib/nativeLibrary';
import { FacetGroupList } from './LocalLibraryBrowse';

const VIEWPORT_PX = 480;
const ROW_PX = 52;
const GROUP_COUNT = 500;
const MAX_MOUNTED_ROWS = 40;
const MAX_FRAME_MS = 32;

const groups: NativeFacetGroup[] = Array.from(
  { length: GROUP_COUNT },
  (_, index) => ({
    name: `Artist ${index}`,
    secondary: '',
    year: null,
    trackCount: 3,
    durationSec: 180,
    sizeBytes: 12_000_000,
  }),
);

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
  stub('scrollHeight', { get: () => GROUP_COUNT * ROW_PX });
  stub('getBoundingClientRect', {
    value(this: HTMLElement) {
      const height =
        this.getAttribute('data-index') === null ? VIEWPORT_PX : ROW_PX;
      return DOMRect.fromRect({ x: 0, y: 0, width: 320, height });
    },
  });
});

afterAll(() => restore.forEach((undo) => undo()));
afterEach(() => cleanup());

describe('LocalLibraryBrowse release facet scroll harness', () => {
  it('virtualizes large facet lists and keeps scroll frames short', async () => {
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

    render(
      <div style={{ height: VIEWPORT_PX }}>
        <FacetGroupList kind="artists" groups={groups} onSelect={vi.fn()} />
      </div>,
    );

    const list = screen.getByRole('list');
    const mounted = () => within(list).getAllByText(/^Artist \d+$/).length;
    expect(mounted()).toBeLessThan(MAX_MOUNTED_ROWS);
    expect(screen.queryByText('Artist 499')).toBeNull();

    await act(async () => {
      for (const top of [0, 1_000, 5_000, 15_000, 24_000]) {
        list.scrollTop = top;
        list.dispatchEvent(new Event('scroll'));
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });

    expect(mounted()).toBeLessThan(MAX_MOUNTED_ROWS);
    const intervals = frameStarts
      .slice(1)
      .map((start, index) => start - frameStarts[index]!);
    expect(Math.max(0, ...intervals)).toBeLessThanOrEqual(MAX_FRAME_MS);

    await act(async () => {
      list.scrollTop = 12_000;
      list.dispatchEvent(new Event('scroll'));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    expect(mounted()).toBeLessThan(MAX_MOUNTED_ROWS);
    expect(screen.queryByText('Artist 0')).toBeNull();

    raf.mockRestore();
    vi.mocked(performance.now).mockRestore();
  });
});
