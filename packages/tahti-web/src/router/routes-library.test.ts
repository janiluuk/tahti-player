import { describe, expect, it } from 'vitest';

import { artistRoute, channelRoute } from './routes-library';

function redirectTarget(
  route: typeof channelRoute | typeof artistRoute,
  ctx: { params: Record<string, string>; search?: Record<string, unknown> },
): { to: string; params?: Record<string, string> } | null {
  const beforeLoad = route.options.beforeLoad as (c: typeof ctx) => void;
  try {
    beforeLoad({ search: {}, ...ctx });
  } catch (thrown) {
    const options = (
      thrown as { options: { to: string; params?: Record<string, string> } }
    ).options;
    return { to: options.to, params: options.params };
  }
  return null;
}

describe('Tahti Radio routes', () => {
  it('opens the Tahti Radio station page from the Tahti Radio channel link', () => {
    expect(
      redirectTarget(channelRoute, { params: { slug: 'tahti-radio' } }),
    ).toEqual({
      to: '/radio/station/$stationId',
      params: { stationId: 'tahti-radio' },
    });
  });

  it('opens the Tahti Radio station page from the Tahti Radio artist link', () => {
    expect(
      redirectTarget(artistRoute, { params: { username: 'tahti-radio' } }),
    ).toEqual({
      to: '/radio/station/$stationId',
      params: { stationId: 'tahti-radio' },
    });
  });

  it('keeps the channel page when the Radio page asks for it', () => {
    expect(
      redirectTarget(channelRoute, {
        params: { slug: 'tahti-radio' },
        search: { view: 'channel' },
      }),
    ).toBeNull();
    expect(
      redirectTarget(channelRoute, {
        params: { slug: 'tahti-radio' },
        search: { edit: true },
      }),
    ).toBeNull();
  });

  it('leaves other channels and artists alone', () => {
    expect(
      redirectTarget(channelRoute, { params: { slug: 'demo' } }),
    ).toBeNull();
    expect(
      redirectTarget(artistRoute, { params: { username: 'demo' } }),
    ).toBeNull();
  });
});
