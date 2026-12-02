import { apiBase } from '../api/http';

const CSRF_COOKIE = 'tahti_csrf';
const CSRF_HEADER = 'X-CSRF-Token';
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let lastSeenToken: string | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }
  for (const part of document.cookie.split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0 && part.slice(0, separator).trim() === CSRF_COOKIE) {
      const value = part.slice(separator + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

/** Whether `url` goes to the Tahti API (same-origin proxy or the configured
 * API origin). Storage presigned URLs and third parties never get the token. */
export function isTahtiApiUrl(url: string, base = apiBase()): boolean {
  let target: URL;
  try {
    target = new URL(url, window.location.href);
  } catch {
    return false;
  }
  if (base.startsWith('http')) {
    const api = new URL(base);
    return (
      target.origin === api.origin && target.pathname.startsWith(api.pathname)
    );
  }
  return (
    target.origin === window.location.origin &&
    (target.pathname.startsWith(`${base}/`) ||
      target.pathname.startsWith('/api/'))
  );
}

/**
 * The API's CSRF token for this session: the `tahti_csrf` cookie, which the
 * API keeps in step with the session even when another tab signs in, else
 * the latest `X-CSRF-Token` response header (the only one a cross-origin
 * client such as desktop can read). Null while the API has CSRF protection
 * off.
 */
export function currentCsrfToken(): string | null {
  return readCsrfCookie() ?? lastSeenToken;
}

export function resetCsrfTokenForTests(): void {
  lastSeenToken = null;
}

/**
 * Wraps `fetch` so every write to the Tahti API carries `X-CSRF-Token`
 * whenever the API has handed one out. Patching `fetch` once covers the
 * dozens of call sites that build their own requests.
 */
export function installCsrfHeader(
  target: typeof globalThis = globalThis,
): void {
  const original = target.fetch;
  if (!original || (original as { csrfWrapped?: true }).csrfWrapped) {
    return;
  }
  const wrapped = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      input instanceof Request
        ? input.url
        : input instanceof URL
          ? input.href
          : input;
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    const toApi = isTahtiApiUrl(url);
    let nextInit = init;
    const token =
      toApi && UNSAFE_METHODS.has(method) ? currentCsrfToken() : null;
    if (token) {
      const headers = new Headers(
        init?.headers ?? (input instanceof Request ? input.headers : undefined),
      );
      if (!headers.has(CSRF_HEADER)) {
        headers.set(CSRF_HEADER, token);
      }
      nextInit = { ...init, headers };
    }
    const response = await original.call(target, input, nextInit);
    if (toApi) {
      const issued = response.headers?.get(CSRF_HEADER);
      if (issued) {
        lastSeenToken = issued;
      }
    }
    return response;
  };
  (wrapped as { csrfWrapped?: true }).csrfWrapped = true;
  target.fetch = wrapped as typeof fetch;
}
