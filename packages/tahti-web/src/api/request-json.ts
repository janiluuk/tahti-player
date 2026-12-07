import { apiErrorDetail, type ApiErrorBody } from './api-error-detail';
import { getAuthSession } from './auth-session-client';
import { apiBase } from './http';

/** Thrown by `requestJson` for a non-2xx response; carries the API's
 * machine-readable `code` when the body has one. */
export class RequestJsonError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    /** Raw JSON body when the server returned one (e.g. 409 `totalMatched`). */
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'RequestJsonError';
  }
}

/** The standard JSON request helper: credentials included plus the bearer
 * token (refreshed once on a 401), JSON in/out, API validation `issues`,
 * `error` or `message` become the thrown message. */
export async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; status: number }> {
  const { headers: initHeaders, ...rest } = init ?? {};
  const res = await getAuthSession().fetchWithAuth(`${apiBase()}${path}`, {
    credentials: 'include',
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...initHeaders,
    },
  });
  if (!res.ok) {
    let detail = `${path} → ${res.status}`;
    let code: string | undefined;
    let body: unknown;
    try {
      body = (await res.json()) as ApiErrorBody & { code?: unknown };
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
    return { data: undefined as T, status: res.status };
  }
  return { data: (await res.json()) as T, status: res.status };
}
