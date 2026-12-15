import { useCallback, useState } from 'react';

export type BroadcastSoftware = 'obs' | 'traktor' | 'icecast';

const SOFTWARE_KEY = 'tahti.goLive.software';
const REMEMBER_KEY = 'tahti.goLive.rememberDestinations';
const RESTORE_KEY = 'tahti.goLive.restoreDestinations';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    return;
  }
}

function isSoftware(value: string | null): value is BroadcastSoftware {
  return value === 'obs' || value === 'traktor' || value === 'icecast';
}

/** The broadcasting app the artist picked last time, OBS until they pick. */
export function useBroadcastSoftware(): [
  BroadcastSoftware,
  (next: BroadcastSoftware) => void,
] {
  const [software, setSoftwareState] = useState<BroadcastSoftware>(() => {
    const saved = readStorage(SOFTWARE_KEY);
    return isSoftware(saved) ? saved : 'obs';
  });
  const setSoftware = useCallback((next: BroadcastSoftware) => {
    writeStorage(SOFTWARE_KEY, next);
    setSoftwareState(next);
  }, []);
  return [software, setSoftware];
}

/** Whether destination switches carry over to the next broadcast. */
export function useRememberDestinations(): [boolean, (next: boolean) => void] {
  const [remember, setRememberState] = useState(
    () => readStorage(REMEMBER_KEY) !== 'false',
  );
  const setRemember = useCallback((next: boolean) => {
    writeStorage(REMEMBER_KEY, next ? null : 'false');
    setRememberState(next);
  }, []);
  return [remember, setRemember];
}

export function rememberDestinations(): boolean {
  return readStorage(REMEMBER_KEY) !== 'false';
}

/** Destination states to put back once a one-off broadcast ends. */
export type DestinationRestore = {
  states: Record<string, boolean>;
  wentLive: boolean;
};

export function readDestinationRestore(): DestinationRestore | null {
  const raw = readStorage(RESTORE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DestinationRestore>;
    if (!parsed.states || typeof parsed.states !== 'object') {
      return null;
    }
    return { states: parsed.states, wentLive: parsed.wentLive === true };
  } catch {
    return null;
  }
}

export function writeDestinationRestore(next: DestinationRestore | null) {
  writeStorage(RESTORE_KEY, next ? JSON.stringify(next) : null);
}

/** Notes a destination's state from before a one-off change, once. */
export function noteDestinationBefore(id: string, enabled: boolean) {
  const current = readDestinationRestore() ?? { states: {}, wentLive: false };
  if (id in current.states) {
    return;
  }
  writeDestinationRestore({
    ...current,
    states: { ...current.states, [id]: enabled },
  });
}

export function markDestinationRestoreLive() {
  const current = readDestinationRestore();
  if (current) {
    writeDestinationRestore({ ...current, wentLive: true });
  }
}

/** Traktor asks for the address and port apart, never a URL. */
export function icecastAddress(server: string): {
  host: string;
  port: string;
  secure: boolean;
} {
  try {
    if (!/^[a-z]+:\/\//i.test(server)) {
      throw new Error('no scheme');
    }
    const url = new URL(server);
    const secure = url.protocol === 'https:';
    return {
      host: url.hostname,
      port: url.port || (secure ? '443' : '80'),
      secure,
    };
  } catch {
    const [host = server, port = '8000'] = server
      .replace(/^[a-z]+:\/\//i, '')
      .split('/')[0]!
      .split(':');
    return { host, port, secure: false };
  }
}

/** Puts one-off destination changes back after the broadcast that used
 * them, and says whether anything changed. */
export async function restoreOneOffDestinations(
  targets: readonly { id: string; enabled: boolean }[],
  patch: (id: string, enabled: boolean) => Promise<{ ok: boolean }>,
): Promise<boolean> {
  const restore = readDestinationRestore();
  if (!restore?.wentLive) {
    return false;
  }
  const changes = targets.filter(
    (target) =>
      target.id in restore.states &&
      restore.states[target.id] !== target.enabled,
  );
  const results = await Promise.all(
    changes.map((target) =>
      patch(target.id, restore.states[target.id]!).catch(() => ({
        ok: false,
      })),
    ),
  );
  if (results.every((result) => result.ok)) {
    writeDestinationRestore(null);
  }
  return changes.length > 0;
}
