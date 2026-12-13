import { dropCookieSession, preferTokenAuth } from '../lib/authTokenPreference';
import { getAuthSession } from './auth-session-client';

export const apiBase = () => {
  if (import.meta.env.VITE_TAHTI_API_URL?.startsWith('http')) {
    return import.meta.env.VITE_TAHTI_API_URL.replace(/\/$/, '');
  }
  return '/tahti-api';
};

const AUTH_BOOTSTRAP_PREFIXES = [
  '/api/auth/login',
  '/api/auth/token/refresh',
  '/api/auth/logout',
  '/api/auth/register',
];

function isAuthBootstrapPath(path: string): boolean {
  return AUTH_BOOTSTRAP_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export async function fetchApi(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = `${apiBase()}${path}`;
  const skipAuthRefresh = isAuthBootstrapPath(path);
  const session = getAuthSession();
  const send = (credentials: RequestCredentials) =>
    skipAuthRefresh
      ? fetch(url, { credentials, ...init })
      : session.fetchWithAuth(url, { credentials, ...init });
  const bearerOnly =
    !skipAuthRefresh &&
    !init?.credentials &&
    preferTokenAuth() &&
    (session.getAccessToken() !== null || dropCookieSession());
  let res = await send(bearerOnly ? 'omit' : 'include');
  if (bearerOnly && res.status === 401 && !dropCookieSession()) {
    res = await send('include');
  }
  return res;
}
