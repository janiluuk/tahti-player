const STORAGE_KEY = 'tahti.auth.preferTokens';
const DROP_STORAGE_KEY = 'tahti.auth.dropCookieSession';

function storedFlag(key: string): boolean | null {
  try {
    const raw = globalThis.localStorage?.getItem(key);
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
  return (
    storedFlag(STORAGE_KEY) ?? import.meta.env.VITE_AUTH_PREFER_TOKENS === '1'
  );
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

/**
 * Whether the browser should stop using the legacy session cookie at all:
 * the access token is the only credential, a 401 means signed out (no
 * retry with the cookie) and `/api/auth/me` is not even asked without a
 * token. Only takes effect while `preferTokenAuth()` is on. A local override
 * (`setDropCookieSession`) wins over `VITE_AUTH_DROP_COOKIE_SESSION=1`. Off
 * by default; visitors with only a legacy cookie session sign in once more.
 */
export function dropCookieSession(): boolean {
  if (!preferTokenAuth()) {
    return false;
  }
  return (
    storedFlag(DROP_STORAGE_KEY) ??
    import.meta.env.VITE_AUTH_DROP_COOKIE_SESSION === '1'
  );
}

/** `null` clears the local override and returns to the build flag. */
export function setDropCookieSession(value: boolean | null): void {
  try {
    if (value === null) {
      globalThis.localStorage?.removeItem(DROP_STORAGE_KEY);
    } else {
      globalThis.localStorage?.setItem(DROP_STORAGE_KEY, value ? '1' : '0');
    }
  } catch {
    return;
  }
}
