import { webT } from '../lib/webT';
import { clearGetCache } from './getCache';
import { apiBase } from './http';
import { getMockSessionUser, setMockSessionUser } from './mock-session';
import { isForceMock } from './mode';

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
    const res = await fetch(`${apiBase()}/api/me/channel/provision`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    clearGetCache();
    if (!res.ok) {
      let detail = `Provision failed (${res.status})`;
      try {
        const body = (await res.json()) as { error?: string };
        if (body.error) {
          detail = body.error;
        }
      } catch {
        // ignore
      }
      return { ok: false, error: detail };
    }
    const data = (await res.json()) as { slug?: string };
    if (!data.slug) {
      return {
        ok: false,
        error: webT()('apiErrors.unexpectedProvisionResponse'),
      };
    }
    return { ok: true, slug: data.slug };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('apiErrors.provisionFailed'),
    };
  }
}
