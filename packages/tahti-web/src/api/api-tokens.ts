import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { apiBase } from './http';
import {
  allowMockFallback,
  apiErrorMeta,
  isForceMock,
  mockFallbackMeta,
} from './mode';
import { requestJson } from './request-json';

export type ApiToken = {
  id: string;
  name: string;
  tokenPrefix: string;
  scopes: Array<'read' | 'write'>;
  lastUsedAt: string | null;
  /** Null or absent: the token never expires. */
  expiresAt?: string | null;
  createdAt: string;
};

export type CreatedApiToken = ApiToken & { token: string };

let mockTokens: ApiToken[] = [
  {
    id: 'token-mock-1',
    name: 'Local development',
    tokenPrefix: 'tk_live_demo',
    scopes: ['read'],
    lastUsedAt: null,
    createdAt: '2026-08-01T12:00:00.000Z',
  },
];

export async function fetchApiTokens(): Promise<{
  data: ApiToken[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: [...mockTokens],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ApiToken[]>('/api/me/api-tokens');
    return { data, meta: { source: 'api' } };
  } catch (error) {
    if (allowMockFallback()) {
      return { data: [...mockTokens], meta: mockFallbackMeta(error) };
    }
    return { data: [], meta: apiErrorMeta(error) };
  }
}

export async function createApiToken(
  name: string,
  scopes: Array<'read' | 'write'>,
  expiresInDays?: number,
): Promise<{ ok: true; data: CreatedApiToken } | { ok: false; error: string }> {
  if (isForceMock()) {
    const token: CreatedApiToken = {
      id: `token-mock-${Date.now()}`,
      name,
      tokenPrefix: 'tk_live_mock',
      scopes,
      lastUsedAt: null,
      expiresAt: expiresInDays
        ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString()
        : null,
      createdAt: new Date().toISOString(),
      token: `tk_live_mock_${Date.now()}`,
    };
    const view: ApiToken = {
      id: token.id,
      name: token.name,
      tokenPrefix: token.tokenPrefix,
      scopes: token.scopes,
      lastUsedAt: token.lastUsedAt,
      expiresAt: token.expiresAt,
      createdAt: token.createdAt,
    };
    mockTokens = [view, ...mockTokens];
    return { ok: true, data: token };
  }
  try {
    const { data } = await requestJson<CreatedApiToken>('/api/me/api-tokens', {
      method: 'POST',
      body: JSON.stringify({
        name,
        scopes,
        ...(expiresInDays ? { expiresInDays } : {}),
      }),
    });
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : i18n.t('web:batch53.failedToCreateToken'),
    };
  }
}

export async function revokeApiToken(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockTokens = mockTokens.filter((token) => token.id !== id);
    return { ok: true };
  }
  try {
    await requestJson<void>(`/api/me/api-tokens/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : i18n.t('web:batch53.failedToRevokeToken'),
    };
  }
}

/** The Tahti API's MCP endpoint, absolute so it can be pasted into an AI tool. */
export function mcpEndpointUrl(): string {
  const base = apiBase();
  const absolute = base.startsWith('http')
    ? base
    : `${window.location.origin}${base}`;
  return `${absolute}/api/v1/mcp`;
}
