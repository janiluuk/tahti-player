import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import { apiBase } from './http';
import { mockFixture } from './lazy-mock/mock-overrides';
import { isStudioMock } from './mode';
import { requestJson } from './request-json';

export type IntegrationScope = 'IMPORT' | 'EXPORT' | 'FINGERPRINT' | 'SCROBBLE';

export type IntegrationView = {
  slug: string;
  name: string;
  description: string;
  scope: IntegrationScope;
  authKind: 'API_KEY' | 'OAUTH';
  installed: boolean;
  connected: boolean;
};

const mockInstalled = new Set<string>();

export function lastFmOauthStartUrl(returnTo: string): string {
  const params = new URLSearchParams({ returnTo });
  return `${apiBase()}/api/me/integrations/lastfm/oauth/start?${params.toString()}`;
}

export async function fetchMeIntegrations(): Promise<{
  data: IntegrationView[];
  source: 'api' | 'mock';
}> {
  if (isStudioMock()) {
    return {
      data: mockFixture('meIntegrations', [
        {
          slug: 'listenbrainz',
          name: 'ListenBrainz',
          description: i18n.t('web:batch52.scrobbleListenBrainz'),
          scope: 'SCROBBLE',
          authKind: 'API_KEY',
          installed: mockInstalled.has('listenbrainz'),
          connected: false,
        },
        {
          slug: 'lastfm',
          name: 'Last.fm',
          description: i18n.t('web:batch52.scrobbleLastFm'),
          scope: 'SCROBBLE',
          authKind: 'OAUTH',
          installed: false,
          connected: mockInstalled.has('lastfm'),
        },
      ]),
      source: 'mock',
    };
  }
  const { data } = await requestJson<{ integrations: IntegrationView[] }>(
    '/api/me/integrations',
  );
  return { data: data.integrations, source: 'api' };
}

export async function installMeIntegration(
  slug: string,
  fields: Record<string, string>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    if (slug === 'listenbrainz' && !fields.userToken?.trim()) {
      return {
        ok: false,
        error: i18n.t('web:accountStringsBatch39.userTokenRequired'),
      };
    }
    if (slug === 'listenbrainz' && fields.userToken.trim() === 'bad') {
      return {
        ok: false,
        error: webT()('apiErrors.listenbrainzTokenIsInvalid'),
      };
    }
    mockInstalled.add(slug);
    return { ok: true };
  }
  try {
    await requestJson(
      `/api/me/integrations/${encodeURIComponent(slug)}/install`,
      {
        method: 'POST',
        body: JSON.stringify({ fields }),
      },
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.installFailed'),
    };
  }
}

export async function uninstallMeIntegration(
  slug: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    mockInstalled.delete(slug);
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/integrations/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('apiErrors.uninstallFailed'),
    };
  }
}

/** Start Last.fm auth with the artist's own API key and shared secret, for
 * servers without LASTFM_API_KEY. Returns the Last.fm authorisation URL to
 * send the browser to; the callback returns to `returnTo`. */
export async function prepareLastFmWithOwnKey(input: {
  apiKey: string;
  apiSecret: string;
  returnTo: string;
}): Promise<{ ok: true; authUrl: string } | { ok: false; error: string }> {
  try {
    const { data } = await requestJson<{ authUrl: string }>(
      '/api/me/integrations/lastfm/prepare',
      {
        method: 'POST',
        body: JSON.stringify({
          apiKey: input.apiKey.trim(),
          apiSecret: input.apiSecret.trim(),
          returnTo: input.returnTo,
        }),
      },
    );
    return { ok: true, authUrl: data.authUrl };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch52.couldNotStartLastFm'),
    };
  }
}
