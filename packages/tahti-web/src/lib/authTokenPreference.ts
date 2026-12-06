const STORAGE_KEY = 'tahti.auth.preferTokens';

function storedPreference(): boolean | null {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw === '1') {
      return true;
    }
    if (raw === '0') {
      return false;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Whether the browser should prefer the JWT access token + refresh cookie
 * over the legacy session cookie. A local override (`setPreferTokenAuth`)
 * wins over the build flag `VITE_AUTH_PREFER_TOKENS=1`. Off by default; the
 * cookie session stays the fallback either way.
 */
export function preferTokenAuth(): boolean {
  return storedPreference() ?? import.meta.env.VITE_AUTH_PREFER_TOKENS === '1';
}

/** `null` clears the local override and returns to the build flag. */
export function setPreferTokenAuth(value: boolean | null): void {
  try {
    if (value === null) {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
    } else {
      globalThis.localStorage?.setItem(STORAGE_KEY, value ? '1' : '0');
    }
  } catch {
    return;
  }
}
