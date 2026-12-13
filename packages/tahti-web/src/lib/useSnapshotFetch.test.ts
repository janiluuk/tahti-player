// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  clearSnapshots,
  peekSnapshot,
  SNAPSHOT_MAX_AGE_MS,
  useSnapshotFetch,
} from './useSnapshotFetch';

describe('useSnapshotFetch', () => {
  afterEach(() => clearSnapshots());

  it('loads once, then renders the saved snapshot at once while it refreshes', async () => {
    const first = renderHook(() =>
      useSnapshotFetch('k', () => Promise.resolve({ n: 1 })),
    );
    expect(first.result.current.loading).toBe(true);
    await waitFor(() => expect(first.result.current.data).toEqual({ n: 1 }));
    first.unmount();

    let resolve: (value: { n: number }) => void = () => undefined;
    const second = renderHook(() =>
      useSnapshotFetch(
        'k',
        () => new Promise<{ n: number }>((r) => (resolve = r)),
      ),
    );
    expect(second.result.current.data).toEqual({ n: 1 });
    expect(second.result.current.loading).toBe(false);
    expect(second.result.current.refreshing).toBe(true);
    await act(async () => resolve({ n: 2 }));
    expect(second.result.current.data).toEqual({ n: 2 });
    expect(second.result.current.refreshing).toBe(false);
  });

  it('navigation remount keeps the snapshot without a blank loading state', async () => {
    let loads = 0;
    const first = renderHook(() =>
      useSnapshotFetch('nav', async () => {
        loads += 1;
        return { page: 'listen' };
      }),
    );
    await waitFor(() =>
      expect(first.result.current.data).toEqual({ page: 'listen' }),
    );
    expect(loads).toBe(1);
    first.unmount();

    const remount = renderHook(() =>
      useSnapshotFetch('nav', async () => {
        loads += 1;
        return { page: 'listen-refreshed' };
      }),
    );
    expect(remount.result.current.data).toEqual({ page: 'listen' });
    expect(remount.result.current.loading).toBe(false);
    await waitFor(() =>
      expect(remount.result.current.data).toEqual({ page: 'listen-refreshed' }),
    );
    expect(loads).toBe(2);
  });

  it('keeps the snapshot and reports the error when a refresh fails', async () => {
    const ok = renderHook(() =>
      useSnapshotFetch('e', () => Promise.resolve('saved')),
    );
    await waitFor(() => expect(ok.result.current.data).toBe('saved'));
    ok.unmount();
    const failing = renderHook(() =>
      useSnapshotFetch<string>('e', () => Promise.reject(new Error('down'))),
    );
    await waitFor(() => expect(failing.result.current.error).toBe('down'));
    expect(failing.result.current.data).toBe('saved');
  });

  it('forgets everything on clearSnapshots', async () => {
    const ok = renderHook(() =>
      useSnapshotFetch('c', () => Promise.resolve('v')),
    );
    await waitFor(() => expect(ok.result.current.data).toBe('v'));
    ok.unmount();
    clearSnapshots();
    const next = renderHook(() =>
      useSnapshotFetch('c', () => new Promise<string>(() => undefined)),
    );
    expect(next.result.current.data).toBeNull();
    expect(next.result.current.loading).toBe(true);
  });

  it('switches to the saved snapshot of a new key and keeps local edits', async () => {
    const { result, rerender } = renderHook(
      ({ k }: { k: string }) =>
        useSnapshotFetch(k, () => Promise.resolve(`loaded ${k}`)),
      { initialProps: { k: 'a' } },
    );
    await waitFor(() => expect(result.current.data).toBe('loaded a'));
    act(() => result.current.mutate((current) => `${current} edited`));
    expect(result.current.data).toBe('loaded a edited');

    rerender({ k: 'b' });
    await waitFor(() => expect(result.current.data).toBe('loaded b'));

    const again = renderHook(() =>
      useSnapshotFetch('a', () => new Promise<string>(() => undefined)),
    );
    expect(again.result.current.data).toBe('loaded a edited');
  });

  it('does not show a snapshot old enough for its image links to have expired', async () => {
    sessionStorage.setItem(
      'tahti-web:snapshot:old',
      JSON.stringify({
        at: Date.now() - SNAPSHOT_MAX_AGE_MS - 1000,
        value: { cover: 'https://cdn.example/x.jpg?X-Amz-Signature=old' },
      }),
    );
    expect(peekSnapshot('old')).toBeNull();
    const view = renderHook(() =>
      useSnapshotFetch('old', () => new Promise<{ cover: string }>(() => {})),
    );
    expect(view.result.current.data).toBeNull();
    expect(view.result.current.loading).toBe(true);

    sessionStorage.setItem(
      'tahti-web:snapshot:recent',
      JSON.stringify({ at: Date.now() - 60_000, value: { n: 1 } }),
    );
    expect(peekSnapshot('recent')).toEqual({ n: 1 });
  });

  it('refreshes when the tab becomes visible after presigned links expire', async () => {
    let calls = 0;
    let now = 1_000_000;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => now);
    try {
      const hook = renderHook(() =>
        useSnapshotFetch('stale-on-wake', async () => {
          calls += 1;
          return { n: calls };
        }),
      );
      await waitFor(() => expect(hook.result.current.data).toEqual({ n: 1 }));
      now += SNAPSHOT_MAX_AGE_MS + 1000;
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await waitFor(() => expect(hook.result.current.data).toEqual({ n: 2 }));
      expect(calls).toBe(2);
    } finally {
      nowSpy.mockRestore();
    }
  });
});
