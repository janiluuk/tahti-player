/** Shared browser → Tahti API transport (cookie credentials plus the bearer
 * token when one is held, JSON). Used by
 * `admin.ts` and available for other domain clients to adopt without
 * duplicating fetch helpers. */

import { webT } from '../lib/webT';
import { getAuthSession } from './auth-session-client';
import { cachedGet, clearGetCache } from './getCache';

export const apiBase = () => {
  if (import.meta.env.VITE_TAHTI_API_URL?.startsWith('http')) {
    return import.meta.env.VITE_TAHTI_API_URL.replace(/\/$/, '');
  }
  return '/tahti-api';
};

export function getJson<T>(path: string): Promise<T> {
  const url = `${apiBase()}${path}`;
  return cachedGet(url, async () => {
    const res = await getAuthSession().fetchWithAuth(url, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`${path} → ${res.status}`);
    }
    return (await res.json()) as T;
  });
}

async function sendJsonUncached<T>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  const res = await getAuthSession().fetchWithAuth(`${apiBase()}${path}`, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    let detail = `${path} → ${res.status}`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody.error) {
        detail = errBody.error;
      }
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function sendJson<T>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<T> {
  // Cleared on both sides of the write: before, so nothing cached is served
  // while it runs; after, so a GET that raced it is not kept either.
  clearGetCache();
  try {
    return await sendJsonUncached<T>(path, method, body);
  } finally {
    clearGetCache();
  }
}

export async function mutate(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await sendJson(path, method, body);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : webT()('apiErrors.failed'),
    };
  }
}
