// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useAutoHideTopBar } from './useAutoHideTopBar';

const SCROLLER_ID = 'test-scroller';

function makeScroller() {
  const el = document.createElement('main');
  el.id = SCROLLER_ID;
  let top = 0;
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = value;
    },
  });
  document.body.appendChild(el);
  return el;
}

function scrollTo(el: HTMLElement, top: number) {
  el.scrollTop = top;
  act(() => {
    el.dispatchEvent(new Event('scroll'));
  });
}

describe('useAutoHideTopBar', () => {
  afterEach(() => {
    document.getElementById(SCROLLER_ID)?.remove();
  });

  it('hides while scrolling down and shows again when scrolling up', () => {
    const el = makeScroller();
    const { result } = renderHook(() => useAutoHideTopBar(SCROLLER_ID, true));
    expect(result.current).toBe(false);

    scrollTo(el, 200);
    expect(result.current).toBe(true);

    scrollTo(el, 150);
    expect(result.current).toBe(false);
  });

  it('ignores jitter under the threshold', () => {
    const el = makeScroller();
    const { result } = renderHook(() => useAutoHideTopBar(SCROLLER_ID, true));
    scrollTo(el, 100);
    expect(result.current).toBe(true);

    scrollTo(el, 96);
    expect(result.current).toBe(true);
  });

  it('shows the bar again at the top of the content', () => {
    const el = makeScroller();
    const { result } = renderHook(() => useAutoHideTopBar(SCROLLER_ID, true));
    scrollTo(el, 300);
    expect(result.current).toBe(true);

    scrollTo(el, 0);
    expect(result.current).toBe(false);
  });

  it('never hides when disabled (desktop layout)', () => {
    const el = makeScroller();
    const { result } = renderHook(() => useAutoHideTopBar(SCROLLER_ID, false));
    scrollTo(el, 400);
    expect(result.current).toBe(false);
  });
});
