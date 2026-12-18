import {
  isCityCalendarEvent,
  matchesHosted,
  type EventsHosted,
} from '../lib/eventSource';
import type { FetchMeta } from './client';
import { fetchEventCalendar } from './event-calendar';
import {
  normalizeEventGallery,
  type ArtistEventGalleryImage,
  type ArtistEventVenue,
} from './events';
import { mockFixture } from './mock-overrides';
import { isForceMock } from './mode';
import { requestJson } from './request-json';

/** One row of `GET /api/v1/events/upcoming`: an artist event plus who
 * plays it. */
export type UpcomingEvent = {
  id: string;
  title: string;
  description: string | null;
  place: string;
  location: string;
  eventUrl: string | null;
  startAt: string;
  endAt?: string | null;
  timezone?: string | null;
  imageUrl?: string | null;
  venue?: ArtistEventVenue | null;
  gallery: ArtistEventGalleryImage[];
  artistDisplayName: string;
  artistUsername: string;
  channelSlug: string | null;
  avatarUrl: string | null;
  importedFrom?: string | null;
};

const MOCK_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;

async function mockUpcoming(
  limit: number,
  hosted: EventsHosted,
  withoutCity: boolean,
): Promise<UpcomingEvent[]> {
  const now = new Date();
  const { data } = await fetchEventCalendar({
    from: now,
    to: new Date(now.getTime() + MOCK_WINDOW_MS),
    hosted,
  });
  return data
    .filter(
      (event) =>
        event.status === 'PUBLISHED' &&
        event.visibility === 'PUBLIC' &&
        !(withoutCity && isCityCalendarEvent(event)),
    )
    .slice(0, limit);
}

/** Upcoming events across all artists, soonest first, optionally only
 * artists' own events or only imported city listings. */
export async function fetchUpcomingEvents(
  limit = 12,
  hosted: EventsHosted = 'all',
  { withoutCity = false }: { withoutCity?: boolean } = {},
): Promise<{
  data: UpcomingEvent[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockFixture(
        'upcomingEvents',
        await mockUpcoming(limit, hosted, withoutCity),
      ),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  const query = new URLSearchParams({ limit: String(limit) });
  if (hosted !== 'all') {
    query.set('hosted', hosted);
  }
  if (withoutCity) {
    query.set('cityEvents', 'exclude');
  }
  try {
    const { data } = await requestJson<UpcomingEvent[]>(
      `/api/v1/events/upcoming?${query.toString()}`,
    );
    return {
      data: Array.isArray(data)
        ? data
            .map((row) => ({
              ...row,
              gallery: normalizeEventGallery(row.gallery),
            }))
            .filter(
              (row) =>
                matchesHosted(row, hosted) &&
                !(withoutCity && isCityCalendarEvent(row)),
            )
        : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return {
      data: [],
      meta: {
        source: 'api',
        reason: err instanceof Error ? err.message : 'fetch failed',
      },
    };
  }
}

/** "Coming up": artists' own events first, then imported listings to fill
 * the row, so hundreds of imported concerts never push an artist's show out.
 * The cities' own calendar listings are left out unless `withCity`. */
export async function fetchComingUpEvents(
  limit = 12,
  { withCity = false }: { withCity?: boolean } = {},
): Promise<{
  data: UpcomingEvent[];
  meta: FetchMeta;
}> {
  const artists = await fetchUpcomingEvents(limit, 'artists');
  if (artists.data.length >= limit) {
    return artists;
  }
  const listings = await fetchUpcomingEvents(
    limit - artists.data.length,
    'listings',
    { withoutCity: !withCity },
  );
  const seen = new Set(artists.data.map((event) => event.id));
  return {
    data: [
      ...artists.data,
      ...listings.data.filter((event) => !seen.has(event.id)),
    ],
    meta: artists.meta.reason ? artists.meta : listings.meta,
  };
}
