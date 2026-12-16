import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchComingUpEvents, fetchUpcomingEvents } from './upcoming-events';

const { requestJson } = vi.hoisted(() => ({ requestJson: vi.fn() }));
vi.mock('./request-json', () => ({ requestJson }));
vi.mock('./mode', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./mode')>()),
  isForceMock: () => false,
}));

function event(id: string, importedFrom: string | null = null) {
  return {
    id,
    title: id,
    description: null,
    place: 'Tavastia',
    location: 'Helsinki',
    eventUrl: null,
    startAt: '2030-06-10T18:00:00.000Z',
    gallery: [],
    artistDisplayName: 'Night Owls',
    artistUsername: 'night-owls',
    channelSlug: null,
    avatarUrl: null,
    importedFrom,
  };
}

function serve(byHosted: Record<string, unknown[]>) {
  requestJson.mockImplementation(async (url: string) => {
    const params = new URL(url, 'https://api.test').searchParams;
    const rows = byHosted[params.get('hosted') ?? 'all'] ?? [];
    return { data: rows.slice(0, Number(params.get('limit'))) };
  });
}

afterEach(() => {
  requestJson.mockReset();
});

describe('upcoming events', () => {
  it('asks the API for one kind of event with hosted=', async () => {
    serve({ listings: [event('l1', 'linkedevents-helsinki')] });
    const { data } = await fetchUpcomingEvents(5, 'listings');
    expect(requestJson).toHaveBeenCalledWith(
      '/api/v1/events/upcoming?limit=5&hosted=listings',
    );
    expect(data.map((row) => row.id)).toEqual(['l1']);
  });

  it('drops the other kind when an older API ignores hosted=', async () => {
    serve({ artists: [event('a1'), event('l1', 'linkedevents-helsinki')] });
    const { data } = await fetchUpcomingEvents(5, 'artists');
    expect(data.map((row) => row.id)).toEqual(['a1']);
  });

  it("fills Coming up with artists' events first, then city listings when asked", async () => {
    serve({
      artists: [event('a1'), event('a2')],
      listings: [
        event('l1', 'linkedevents-helsinki'),
        event('l2', 'linkedevents-espooevents'),
      ],
    });
    const { data } = await fetchComingUpEvents(3, { withCity: true });
    expect(data.map((row) => row.id)).toEqual(['a1', 'a2', 'l1']);
    expect(requestJson).toHaveBeenLastCalledWith(
      '/api/v1/events/upcoming?limit=1&hosted=listings',
    );
  });

  it("leaves the cities' calendar listings out of Coming up by default", async () => {
    serve({
      artists: [event('a1')],
      listings: [event('l1', 'linkedevents-helsinki'), event('c1', 'biletti')],
    });
    const { data } = await fetchComingUpEvents(3);
    expect(data.map((row) => row.id)).toEqual(['a1', 'c1']);
    expect(requestJson).toHaveBeenLastCalledWith(
      '/api/v1/events/upcoming?limit=2&hosted=listings&cityEvents=exclude',
    );
  });

  it('skips the listings call when artists fill the row', async () => {
    serve({ artists: [event('a1'), event('a2')] });
    const { data } = await fetchComingUpEvents(2);
    expect(data).toHaveLength(2);
    expect(requestJson).toHaveBeenCalledTimes(1);
  });
});
