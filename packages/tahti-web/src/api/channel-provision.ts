import { webT } from '../lib/webT';
import { clearGetCache } from './getCache';
import {
  getMockSessionUser,
  setMockSessionUser,
} from './lazy-mock/mock-session';
import { isForceMock } from './mode';
import { requestJson, RequestJsonError } from './request-json';

export async function provisionChannel(): Promise<
  { ok: true; slug: string } | { ok: false; error: string }
> {
  if (isForceMock()) {
    const user = getMockSessionUser();
    if (!user) {
      return {
        ok: false,
        error: webT()('apiErrors.logInFirstToCreateAChannel'),
      };
    }
    const slug = user.username || 'demo';
    setMockSessionUser({
      ...user,
      channel: {
        slug,
        state: 'OFFLINE',
      },
    });
    return { ok: true, slug };
  }
  try {
    const { data } = await requestJson<{ slug?: string }>(
      '/api/me/channel/provision',
      { method: 'POST' },
    );
    clearGetCache();
    if (!data.slug) {
      return {
        ok: false,
        error: webT()('apiErrors.unexpectedProvisionResponse'),
      };
    }
    return { ok: true, slug: data.slug };
  } catch (err) {
    if (err instanceof RequestJsonError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('apiErrors.provisionFailed'),
    };
  }
}
