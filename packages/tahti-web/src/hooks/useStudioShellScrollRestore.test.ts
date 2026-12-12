import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useStudioShellScrollRestore } from './useStudioShellScrollRestore';

describe('useStudioShellScrollRestore', () => {
  let port: HTMLDivElement;

  beforeEach(() => {
    sessionStorage.clear();
    port = document.createElement('div');
    port.setAttribute('data-studio-shell', '');
    Object.defineProperty(port, 'scrollTop', {
      configurable: true,
      writable: true,
      value: 0,
    });
    document.body.appendChild(port);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
  });

  afterEach(() => {
    port.remove();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('restores a saved scroll position for the pathname', () => {
    sessionStorage.setItem('tahti-shell-scroll:/library', '240');
    renderHook(() => useStudioShellScrollRestore('/library'));
    expect(port.scrollTop).toBe(240);
  });

  it('persists the previous path scroll when navigating away', () => {
    const { rerender } = renderHook(
      ({ path }) => useStudioShellScrollRestore(path),
      { initialProps: { path: '/listen' } },
    );
    port.scrollTop = 180;
    rerender({ path: '/radio' });
    expect(sessionStorage.getItem('tahti-shell-scroll:/listen')).toBe('180');
  });

  it('remembers a listing by its filters and leaves the scroll alone when a filter changes', () => {
    const { rerender } = renderHook(
      ({ path }) => useStudioShellScrollRestore(path),
      { initialProps: { path: '/discover?tab=events' } },
    );
    port.scrollTop = 500;
    rerender({ path: '/discover?tab=events&allEvents=true' });
    expect(port.scrollTop).toBe(500);
    port.scrollTop = 620;
    rerender({ path: '/events/e1' });
    expect(port.scrollTop).toBe(0);
    rerender({ path: '/discover?tab=events&allEvents=true' });
    expect(port.scrollTop).toBe(620);
  });

  it('keeps trying while the page is too short, then stops when the visitor scrolls', () => {
    sessionStorage.setItem('tahti-shell-scroll:/discover?tab=events', '800');
    let max = 0;
    let stored = 0;
    Object.defineProperty(port, 'scrollTop', {
      configurable: true,
      get: () => stored,
      set: (value: number) => {
        stored = Math.min(value, max);
      },
    });
    const frames: FrameRequestCallback[] = [];
    vi.mocked(window.requestAnimationFrame).mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    renderHook(() => useStudioShellScrollRestore('/discover?tab=events'));
    frames.shift()!(0);
    expect(port.scrollTop).toBe(0);
    max = 2000;
    frames.shift()!(0);
    expect(port.scrollTop).toBe(800);
    expect(frames).toHaveLength(0);
  });

  it('stops restoring once the visitor scrolls', () => {
    sessionStorage.setItem('tahti-shell-scroll:/library', '800');
    let stored = 0;
    Object.defineProperty(port, 'scrollTop', {
      configurable: true,
      get: () => stored,
      set: () => {
        stored = 0;
      },
    });
    const frames: FrameRequestCallback[] = [];
    vi.mocked(window.requestAnimationFrame).mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    renderHook(() => useStudioShellScrollRestore('/library'));
    frames.shift()!(0);
    port.dispatchEvent(new Event('wheel'));
    frames.shift()?.(0);
    expect(frames).toHaveLength(0);
  });
});
