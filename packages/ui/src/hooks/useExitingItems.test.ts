import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useExitingItems } from './useExitingItems';

const list = (...ids: string[]) => ids.map((id) => ({ id }));
const view = (rows: { item: { id: string }; exiting: boolean }[]) =>
  rows.map((row) => `${row.item.id}${row.exiting ? '-' : ''}`);

describe('useExitingItems', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps a removed item in its place until the exit ends', () => {
    const { result, rerender } = renderHook(
      ({ items }) => useExitingItems(items, 150),
      { initialProps: { items: list('a', 'b', 'c') } },
    );
    rerender({ items: list('a', 'c') });
    expect(view(result.current)).toEqual(['a', 'b-', 'c']);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(view(result.current)).toEqual(['a', 'c']);
  });

  it('puts a removed first item first and lets a re-added one stay', () => {
    const { result, rerender } = renderHook(
      ({ items }) => useExitingItems(items, 150),
      { initialProps: { items: list('a', 'b') } },
    );
    rerender({ items: list('b') });
    expect(view(result.current)).toEqual(['a-', 'b']);
    rerender({ items: list('a', 'b') });
    expect(view(result.current)).toEqual(['a', 'b']);
  });

  it('drops removed items at once without an exit duration', () => {
    const { result, rerender } = renderHook(
      ({ items }) => useExitingItems(items, 0),
      { initialProps: { items: list('a', 'b') } },
    );
    rerender({ items: list('b') });
    expect(view(result.current)).toEqual(['b']);
  });

  it('ignores a new array with the same ids', () => {
    const { result, rerender } = renderHook(
      ({ items }) => useExitingItems(items, 150),
      { initialProps: { items: list('a', 'b') } },
    );
    rerender({ items: list('a', 'b') });
    expect(view(result.current)).toEqual(['a', 'b']);
  });
});
