import { webT } from '../../lib/webT';
import type { FetchMeta } from '.././client';
import { failMeta, isStudioMock } from '.././mode';
import { requestJson } from '.././request-json';

export async function checkSlugAvailable(
  slug: string,
): Promise<{ available: boolean; reason?: string; meta: FetchMeta }> {
  if (isStudioMock()) {
    return {
      available: slug.length >= 3 && slug !== 'taken',
      reason: slug === 'taken' ? 'taken' : undefined,
      meta: { source: 'mock' },
    };
  }
  try {
    const { data } = await requestJson<{ available: boolean; reason?: string }>(
      `/api/me/channel/slug-available?slug=${encodeURIComponent(slug)}`,
    );
    return { ...data, meta: { source: 'api' } };
  } catch (err) {
    return { available: false, reason: 'error', meta: failMeta(err) };
  }
}

/** Mirrors `ChannelSlugUpdateResponseSchema` in `@tahti/shared`. */
type ChannelSlugUpdateResponse = {
  slug: string;
  rtmpStreamKey: string;
  previousSlugRedirectExpiresAt: string | null;
};

export type ChannelSlugRenamed = {
  ok: true;
  slug: string;
  /** The API mints a new RTMP stream key on every rename. */
  rtmpStreamKey: string | null;
  previousSlugRedirectExpiresAt: string | null;
};

export async function updateChannelSlug(
  slug: string,
): Promise<ChannelSlugRenamed | { ok: false; error: string }> {
  if (isStudioMock()) {
    if (slug.length < 3) {
      return { ok: false, error: webT()('apiErrors.slugTooShort') };
    }
    return {
      ok: true,
      slug,
      rtmpStreamKey: `${slug}__mock`,
      previousSlugRedirectExpiresAt: new Date(
        Date.now() + 90 * 24 * 60 * 60 * 1000,
      ).toISOString(),
    };
  }
  try {
    const { data } = await requestJson<Partial<ChannelSlugUpdateResponse>>(
      '/api/me/channel/slug',
      { method: 'PATCH', body: JSON.stringify({ slug }) },
    );
    return {
      ok: true,
      slug: data.slug ?? slug,
      rtmpStreamKey: data.rtmpStreamKey ?? null,
      previousSlugRedirectExpiresAt: data.previousSlugRedirectExpiresAt ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.renameFailed'),
    };
  }
}

export async function setCustomDomain(
  domain: string,
): Promise<
  | { ok: true; domain: string; txtHost: string; txtRecord: string }
  | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return {
      ok: true,
      domain,
      txtHost: `_tahti.${domain}`,
      txtRecord: 'tahti-verify=mock-token',
    };
  }
  try {
    const { data } = await requestJson<{
      domain: string;
      txtHost: string;
      txtRecord: string;
    }>('/api/me/channel/custom-domain', {
      method: 'POST',
      body: JSON.stringify({ domain }),
    });
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('apiErrors.setDomainFailed'),
    };
  }
}

export async function verifyCustomDomain(): Promise<
  { ok: true; verified: boolean } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return { ok: true, verified: true };
  }
  try {
    const { data } = await requestJson<{ verified?: boolean; ok?: boolean }>(
      '/api/me/channel/custom-domain/verify',
      { method: 'POST' },
    );
    return { ok: true, verified: Boolean(data.verified ?? data.ok) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.verifyFailed'),
    };
  }
}
