import { dropCookieSession, preferTokenAuth } from '../lib/authTokenPreference';
import { apiErrorDetail, type ApiErrorBody } from './api-error-detail';
import { getAuthSession } from './auth-session-client';
import { cachedGet, clearGetCache } from './getCache';
import { apiBase } from './http';
import { RequestJsonError } from './request-json';

type JsonResponse<T> = { data: T; status: number; headers: Headers };

/** Browser calls go through Vite proxy → Tahti API (avoids CORS). GETs are
 * served from the short-lived response cache (`getCache.ts`); any other
 * method clears it before and after the request. */
export async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<JsonResponse<T>> {
  const method = (init?.method ?? 'GET').toUpperCase();
  if (method === 'GET' && !init?.body && !init?.signal) {
    return cachedGet(`${apiBase()}${path}`, () =>
      requestJsonUncached<T>(path, init),
    );
  }
  if (method === 'GET' || method === 'HEAD') {
    return requestJsonUncached<T>(path, init);
  }
  clearGetCache();
  try {
    return await requestJsonUncached<T>(path, init);
  } finally {
    clearGetCache();
  }
}

async function requestJsonUncached<T>(
  path: string,
  init?: RequestInit,
): Promise<JsonResponse<T>> {
  const { headers: initHeaders, ...rest } = init ?? {};
  const headers = {
    Accept: 'application/json',
    ...(rest.body && !(rest.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...initHeaders,
  };
  const url = `${apiBase()}${path}`;
  const skipAuthRefresh =
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/token/refresh') ||
    path.startsWith('/api/auth/logout') ||
    path.startsWith('/api/auth/register');
  const session = getAuthSession();
  const send = (credentials: RequestCredentials) =>
    skipAuthRefresh
      ? fetch(url, { credentials, ...rest, headers })
      : session.fetchWithAuth(url, { credentials, ...rest, headers });
  const bearerOnly =
    !skipAuthRefresh &&
    !rest.credentials &&
    preferTokenAuth() &&
    (session.getAccessToken() !== null || dropCookieSession());
  let res = await send(bearerOnly ? 'omit' : 'include');
  if (bearerOnly && res.status === 401 && !dropCookieSession()) {
    res = await send('include');
  }
  if (!res.ok) {
    let detail = `${path} → ${res.status}`;
    let code: string | undefined;
    let body: unknown;
    try {
      body = await res.json();
      const parsed = body as ApiErrorBody & { code?: unknown };
      detail = apiErrorDetail(parsed, detail);
      if (typeof parsed.code === 'string') {
        code = parsed.code;
      }
    } catch {
      // ignore
    }
    throw new RequestJsonError(detail, res.status, code, body);
  }
  if (res.status === 204) {
    return {
      data: undefined as T,
      status: res.status,
      headers: res.headers,
    };
  }
  return {
    data: (await res.json()) as T,
    status: res.status,
    headers: res.headers,
  };
}

export async function getJson<T>(path: string): Promise<T> {
  const { data } = await requestJson<T>(path);
  return data;
}

export function errorOr(err: unknown, message: string): Error {
  return err instanceof Error ? err : new Error(message);
}
