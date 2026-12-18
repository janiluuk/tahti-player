import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthSession } from './AuthSession';
import { createMemoryStorage } from './storage';
import type { AuthSessionState } from './types';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function refreshCalls(fetchMock: ReturnType<typeof vi.fn>): number {
  return fetchMock.mock.calls.filter(([url]) =>
    String(url).includes('/token/refresh'),
  ).length;
}

function setup(options: { storedToken?: string | null } = {}) {
  const win = new EventTarget();
  vi.stubGlobal('window', win);
  const clock = { now: 1_700_000_000_000 };
  const storage = createMemoryStorage(
    options.storedToken === undefined ? 'rfr_1' : options.storedToken,
  );
  const network = {
    online: true,
    status: 200,
    seq: 0,
  };
  const fetchMock = vi.fn(async () => {
    if (!network.online) {
      throw new TypeError('Failed to fetch');
    }
    if (network.status !== 200) {
      return json({ error: 'refresh failed' }, network.status);
    }
    network.seq += 1;
    return json({
      accessToken: `a${network.seq + 1}`,
      expiresIn: 900,
      refreshToken: `rfr_${network.seq + 1}`,
    });
  });
  const auth = new AuthSession({
    apiBase: 'https://api.test',
    storage,
    fetch: fetchMock as unknown as typeof fetch,
    now: () => clock.now,
  });
  const sleep = (ms: number) => {
    clock.now += ms;
  };
  return { win, clock, storage, network, fetchMock, auth, sleep };
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('AuthSession sleep / wake', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('refreshes an access token that expired during sleep when the window regains focus', async () => {
    const { win, auth, storage, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });

    sleep(60 * 60 * 1000);
    expect(auth.getAccessToken()).toBe('a1');
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(auth.getAccessToken()).toBe('a2'));

    expect(refreshCalls(fetchMock)).toBe(1);
    expect(storage.getRefreshToken()).toBe('rfr_2');
    auth.stop();
  });

  it('does not refresh on wake while the access token is still fresh', async () => {
    const { win, auth, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });

    sleep(5 * 60 * 1000);
    win.dispatchEvent(new Event('focus'));
    await flush();

    expect(refreshCalls(fetchMock)).toBe(0);
    expect(auth.getAccessToken()).toBe('a1');
    auth.stop();
  });

  it('refreshes once when focus and online both fire on wake', async () => {
    const { win, auth, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });

    sleep(2 * 60 * 60 * 1000);
    win.dispatchEvent(new Event('online'));
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(auth.getAccessToken()).toBe('a2'));

    expect(refreshCalls(fetchMock)).toBe(1);
    auth.stop();
  });

  it('keeps the signed-in state when the wake happens offline and refreshes when the network returns', async () => {
    const { win, auth, storage, network, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });
    const states: AuthSessionState['status'][] = [];
    auth.onChange((state) => states.push(state.status));

    sleep(60 * 60 * 1000);
    network.online = false;
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() =>
      expect(refreshCalls(fetchMock)).toBeGreaterThanOrEqual(1),
    );
    await flush();

    expect(auth.getState().status).toBe('signed-in');
    expect(states).not.toContain('signed-out');
    expect(storage.getRefreshToken()).toBe('rfr_1');

    network.online = true;
    win.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(auth.getAccessToken()).toBe('a2'));
    expect(storage.getRefreshToken()).toBe('rfr_2');
    auth.stop();
  });

  it('signs out once and clears the stored token when the refresh token expired during sleep', async () => {
    const { win, auth, storage, network, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });
    const signedOut = vi.fn();
    auth.onChange((state) => {
      if (state.status === 'signed-out') {
        signedOut();
      }
    });

    sleep(90 * 24 * 60 * 60 * 1000);
    network.status = 401;
    win.dispatchEvent(new Event('focus'));
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(auth.getState().status).toBe('signed-out'));
    await flush();

    expect(signedOut).toHaveBeenCalledTimes(1);
    expect(refreshCalls(fetchMock)).toBe(1);
    expect(storage.getRefreshToken()).toBeNull();
    auth.stop();
  });

  it('keeps the token and stays signed in when the server is down on wake', async () => {
    const { win, auth, storage, network, fetchMock, sleep } = setup();
    auth.start();
    await auth.setFromLogin({
      accessToken: 'a1',
      expiresIn: 900,
      refreshToken: 'rfr_1',
    });

    sleep(60 * 60 * 1000);
    network.status = 503;
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() =>
      expect(refreshCalls(fetchMock)).toBeGreaterThanOrEqual(1),
    );
    await flush();

    expect(auth.getState().status).toBe('signed-in');
    expect(storage.getRefreshToken()).toBe('rfr_1');
    auth.stop();
  });
});

describe('AuthSession offline cold start', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stays signed out without losing the stored token, then restores on focus', async () => {
    const { win, auth, storage, network, fetchMock } = setup();
    network.online = false;
    auth.start();

    await expect(auth.restore()).resolves.toBe(false);
    expect(auth.getState()).toEqual({ status: 'signed-out' });
    expect(storage.getRefreshToken()).toBe('rfr_1');

    network.online = true;
    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(auth.getAccessToken()).toBe('a2'));
    expect(storage.getRefreshToken()).toBe('rfr_2');
    expect(refreshCalls(fetchMock)).toBe(2);
    auth.stop();
  });

  it('keeps retrying on each wake until the network is back, then stops', async () => {
    const { win, auth, storage, network, fetchMock } = setup();
    network.online = false;
    auth.start();
    await auth.restore();

    win.dispatchEvent(new Event('focus'));
    await vi.waitFor(() => expect(refreshCalls(fetchMock)).toBe(2));
    await flush();
    expect(auth.getState()).toEqual({ status: 'signed-out' });
    expect(storage.getRefreshToken()).toBe('rfr_1');

    network.online = true;
    win.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(auth.getAccessToken()).toBe('a2'));
    const callsAfterRestore = refreshCalls(fetchMock);

    win.dispatchEvent(new Event('focus'));
    win.dispatchEvent(new Event('online'));
    await flush();
    expect(refreshCalls(fetchMock)).toBe(callsAfterRestore);
    auth.stop();
  });

  it('drops the stored token when the first online attempt is rejected', async () => {
    const { win, auth, storage, network } = setup();
    network.online = false;
    auth.start();
    await auth.restore();

    network.online = true;
    network.status = 401;
    win.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(storage.getRefreshToken()).toBeNull());
    expect(auth.getState()).toEqual({ status: 'signed-out' });

    network.status = 200;
    win.dispatchEvent(new Event('focus'));
    await flush();
    expect(auth.getState()).toEqual({ status: 'signed-out' });
    auth.stop();
  });

  it('does not call the API on a cold start with nothing stored, even after wake', async () => {
    const { win, auth, fetchMock } = setup({ storedToken: null });
    auth.start();

    await expect(auth.restore()).resolves.toBe(false);
    win.dispatchEvent(new Event('focus'));
    win.dispatchEvent(new Event('online'));
    await flush();

    expect(fetchMock).not.toHaveBeenCalled();
    auth.stop();
  });
});
