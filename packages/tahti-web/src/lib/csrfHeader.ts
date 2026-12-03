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
      if (!value) {
        return null;
      }
      try {
        return decodeURIComponent(value);
      } catch {
        return null;
      }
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

function isReplayable(init?: RequestInit): boolean {
  const body = init?.body;
  if (body === undefined || body === null) {
    return true;
  }
  return !(
    typeof ReadableStream !== 'undefined' && body instanceof ReadableStream
  );
}

function withCsrfHeader(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  token: string,
  overwrite: boolean,
): RequestInit {
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );
  if (overwrite || !headers.has(CSRF_HEADER)) {
    headers.set(CSRF_HEADER, token);
  }
  return { ...init, headers };
}

async function isCsrfFailure(response: Response): Promise<boolean> {
  try {
    const body = (await response.clone().json()) as { code?: unknown };
    return body?.code === 'csrf_failed';
  } catch {
    return false;
  }
}

/**
 * Wraps `fetch` so every write to the Tahti API carries `X-CSRF-Token`
 * whenever the API has handed one out, and replays a write once with the
 * fresh token when the API answers `csrf_failed`. Patching `fetch` once covers the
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
    const unsafe = toApi && UNSAFE_METHODS.has(method);
    const replayable = unsafe && isReplayable(init);
    const retryInput =
      replayable && input instanceof Request ? input.clone() : input;
    const token = unsafe ? currentCsrfToken() : null;
    const response = await original.call(
      target,
      input,
      token ? withCsrfHeader(input, init, token, false) : init,
    );
    if (!toApi) {
      return response;
    }
    const issued = response.headers?.get(CSRF_HEADER);
    if (issued) {
      lastSeenToken = issued;
    } else if (response.status === 401) {
      lastSeenToken = null;
    }
    if (
      replayable &&
      issued &&
      issued !== token &&
      response.status === 403 &&
      (await isCsrfFailure(response))
    ) {
      return original.call(
        target,
        retryInput,
        withCsrfHeader(retryInput, init, issued, true),
      );
    }
    return response;
  };
  (wrapped as { csrfWrapped?: true }).csrfWrapped = true;
  target.fetch = wrapped as typeof fetch;
}
