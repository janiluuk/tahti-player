// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  SWIPE_DISMISS_PX,
  useSwipeDownToDismiss,
} from './useSwipeDownToDismiss';

if (!('PointerEvent' in window)) {
  class TestPointerEvent extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
    }
  }
  Object.assign(window, { PointerEvent: TestPointerEvent });
}

function Bar({
  enabled,
  onDismiss,
  onTap,
}: {
  enabled: boolean;
  onDismiss: () => void;
  onTap: () => void;
}) {
  const swipe = useSwipeDownToDismiss(enabled, onDismiss);
  return (
    <div data-testid="bar" style={swipe.style} {...swipe.handlers}>
      <button type="button" onClick={onTap}>
        Play
      </button>
    </div>
  );
}

function drag(target: Element, dy: number, ms = 400) {
  let now = 1_000;
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
  fireEvent.pointerDown(target, { clientY: 100, pointerId: 1, button: 0 });
  now += ms / 2;
  fireEvent.pointerMove(target, { clientY: 100 + dy / 2, pointerId: 1 });
  now += ms / 2;
  fireEvent.pointerMove(target, { clientY: 100 + dy, pointerId: 1 });
  fireEvent.pointerUp(target, { clientY: 100 + dy, pointerId: 1 });
  clock.mockRestore();
}

describe('useSwipeDownToDismiss', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('dismisses after a long enough swipe down and does not click the button', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const onTap = vi.fn();
    render(<Bar enabled onDismiss={onDismiss} onTap={onTap} />);
    const button = screen.getByRole('button', { name: 'Play' });
    drag(button, SWIPE_DISMISS_PX + 10);
    fireEvent.click(button);
    expect(onTap).not.toHaveBeenCalled();
    act(() => vi.runAllTimers());
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('springs back after a short, slow drag', () => {
    const onDismiss = vi.fn();
    render(<Bar enabled onDismiss={onDismiss} onTap={vi.fn()} />);
    drag(screen.getByTestId('bar'), 20, 1000);
    expect(onDismiss).not.toHaveBeenCalled();
    expect(screen.getByTestId('bar').style.transform).toBe('');
  });

  it('does nothing while disabled, and taps still click', () => {
    const onDismiss = vi.fn();
    const onTap = vi.fn();
    render(<Bar enabled={false} onDismiss={onDismiss} onTap={onTap} />);
    const button = screen.getByRole('button', { name: 'Play' });
    drag(button, 200);
    fireEvent.click(button);
    expect(onDismiss).not.toHaveBeenCalled();
    expect(onTap).toHaveBeenCalled();
  });
});
