import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { mockVenues } from './lazy-mock/mock';
import { mockFixture } from './lazy-mock/mock-overrides';
import { failMeta, isForceMock, isStudioMock } from './mode';
import { requestJson } from './request-json';

export type ArtistEventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
export type ArtistEventRole = 'PERFORMER' | 'HOST' | 'GUEST';
export type ArtistEventParticipantStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';
export type ArtistEventVisibility = 'PUBLIC' | 'FANS';

export type ArtistEventVenue = {
  id: string;
  slug: string;
  name: string;
  city: string;
};

export type ArtistEventParticipant = {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  channelSlug: string | null;
  role: ArtistEventRole;
  status: ArtistEventParticipantStatus;
};

export type ArtistEventGalleryImage = { url: string; caption: string };

export function normalizeEventGallery(raw: unknown): ArtistEventGalleryImage[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object') {
      return [];
    }
    const { url, caption } = item as { url?: unknown; caption?: unknown };
    return typeof url === 'string' && url
      ? [{ url, caption: typeof caption === 'string' ? caption : '' }]
      : [];
  });
}

export type ArtistEvent = {
  id: string;
  title: string;
  description: string;
  place: string;
  location: string;
  eventUrl: string | null;
  ticketUrl: string | null;
  imageUrl: string | null;
  startAt: string;
  endAt: string | null;
  timezone: string | null;
  venue: ArtistEventVenue | null;
  visibility: ArtistEventVisibility;
  status: ArtistEventStatus;
  publishedAt: string | null;
  participants: ArtistEventParticipant[];
  gallery: ArtistEventGalleryImage[];
  /** Outside calendar an imported listing came from; null for an artist's
   * own event. */
  importedFrom?: string | null;
  /** Where the event happens: its own point from the source, else its
   * venue's. Null when only the town is known. */
  position?: { lat: number; lng: number } | null;
  /** Who plays; `username` is set when the name is one Tahti artist. */
  lineup?: ArtistEventLineupEntry[];
  /** Ticket sale state from the ticket seller, for imported listings. */
  ticketStatus?: ArtistEventTicketStatus | null;
  ticketSaleStartsAt?: string | null;
  priceText?: string | null;
  isFree?: boolean | null;
};

export type ArtistEventTicketStatus = 'ON_SALE' | 'SOLD_OUT' | 'NOT_YET';

const TICKET_STATUSES: readonly ArtistEventTicketStatus[] = [
  'ON_SALE',
  'SOLD_OUT',
  'NOT_YET',
];

function normalizeTicketStatus(raw: unknown): ArtistEventTicketStatus | null {
  return TICKET_STATUSES.find((status) => status === raw) ?? null;
}

export type ArtistEventLineupEntry = {
  name: string;
  url: string | null;
  username: string | null;
};

function normalizeLineup(raw: unknown): ArtistEventLineupEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((item) => {
    const entry = item as Partial<ArtistEventLineupEntry> | null;
    const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
    if (!name) {
      return [];
    }
    return [
      {
        name,
        url: typeof entry?.url === 'string' && entry.url ? entry.url : null,
        username:
          typeof entry?.username === 'string' && entry.username
            ? entry.username
            : null,
      },
    ];
  });
}

export function normalizeEvent(
  raw: Partial<ArtistEvent> &
    Pick<ArtistEvent, 'id' | 'title' | 'place' | 'location' | 'startAt'>,
): ArtistEvent {
  return {
    ...raw,
    description: raw.description ?? '',
    eventUrl: raw.eventUrl ?? null,
    ticketUrl: raw.ticketUrl ?? null,
    imageUrl: raw.imageUrl ?? null,
    endAt: raw.endAt ?? null,
    timezone: raw.timezone ?? null,
    venue: raw.venue ?? null,
    visibility: raw.visibility === 'FANS' ? 'FANS' : 'PUBLIC',
    status: raw.status ?? 'PUBLISHED',
    publishedAt: raw.publishedAt ?? null,
    participants: Array.isArray(raw.participants) ? raw.participants : [],
    gallery: normalizeEventGallery(raw.gallery),
    lineup: normalizeLineup(raw.lineup),
    ticketStatus: normalizeTicketStatus(raw.ticketStatus),
    ticketSaleStartsAt: raw.ticketSaleStartsAt ?? null,
    priceText:
      typeof raw.priceText === 'string' && raw.priceText.trim()
        ? raw.priceText.trim()
        : null,
    isFree: typeof raw.isFree === 'boolean' ? raw.isFree : null,
  };
}

export async function fetchMyEvents(): Promise<{
  data: ArtistEvent[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const { mockEventsAroundNow } = await import('./events-fixtures');
    return {
      data: mockFixture('myEvents', mockEventsAroundNow()).map(normalizeEvent),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ArtistEvent[]>('/api/me/events');
    return {
      data: Array.isArray(data) ? data.map(normalizeEvent) : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export type CreateArtistEventInput = {
  title: string;
  description: string;
  place: string;
  location: string;
  eventUrl?: string;
  ticketUrl?: string;
  imageUrl?: string;
  startAt: string;
  endAt?: string | null;
  timezone?: string | null;
  venueId?: string | null;
  visibility?: ArtistEventVisibility;
  status?: 'DRAFT' | 'PUBLISHED';
  shareTo?: Array<'MASTODON' | 'BLUESKY'>;
  /** On update, replaces the whole gallery. */
  gallery?: ArtistEventGalleryImage[];
  /** On update, replaces the whole lineup; the API links Tahti artists. */
  lineup?: Array<{ name: string; url?: string | null }>;
};

function mockEventVenue(
  venueId: string | null | undefined,
): ArtistEventVenue | null {
  const venue = venueId ? mockVenues().find((v) => v.id === venueId) : null;
  return venue
    ? {
        id: venue.id,
        slug: venue.slug,
        name: venue.name,
        city: venue.city ?? '',
      }
    : null;
}

export async function createEvent(
  input: CreateArtistEventInput,
): Promise<{ ok: true; data: ArtistEvent } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const { mockEvents } = await import('./events-fixtures');
    const status = input.status ?? 'PUBLISHED';
    const row: ArtistEvent = {
      id: `evt-mock-${Date.now()}`,
      title: input.title,
      description: input.description,
      place: input.place,
      location: input.location,
      eventUrl: input.eventUrl ?? null,
      ticketUrl: input.ticketUrl ?? null,
      imageUrl: input.imageUrl ?? null,
      startAt: input.startAt,
      endAt: input.endAt ?? null,
      timezone: input.timezone ?? null,
      venue: mockEventVenue(input.venueId),
      visibility: input.visibility ?? 'PUBLIC',
      status,
      publishedAt: status === 'PUBLISHED' ? new Date().toISOString() : null,
      participants: [],
      gallery: input.gallery ?? [],
      lineup: (input.lineup ?? []).map((entry) => ({
        name: entry.name,
        url: entry.url ?? null,
        username: null,
      })),
    };
    mockEvents.push(row);
    mockEvents.sort((a, b) => a.startAt.localeCompare(b.startAt));
    return { ok: true, data: row };
  }
  try {
    const { data } = await requestJson<ArtistEvent>('/api/me/events', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return { ok: true, data: normalizeEvent(data) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotAddEvent'),
    };
  }
}

/** `PATCH /api/me/events/:id`. An empty `eventUrl` or `description` clears it.
 * Unlike `createEvent`, followers are not notified again. */
export async function updateEvent(
  id: string,
  input: Partial<CreateArtistEventInput>,
): Promise<{ ok: true; data: ArtistEvent } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const { mockEvents } = await import('./events-fixtures');
    const row = mockEvents.find((e) => e.id === id);
    if (!row) {
      return { ok: false, error: i18n.t('web:batch53.eventNotFound') };
    }
    const { venueId, ...fields } = input;
    Object.assign(row, {
      ...fields,
      ...(venueId !== undefined ? { venue: mockEventVenue(venueId) } : {}),
      ...(input.eventUrl !== undefined
        ? { eventUrl: input.eventUrl || null }
        : {}),
      ...(input.ticketUrl !== undefined
        ? { ticketUrl: input.ticketUrl || null }
        : {}),
      ...(input.imageUrl !== undefined
        ? { imageUrl: input.imageUrl || null }
        : {}),
    });
    mockEvents.sort((a, b) => a.startAt.localeCompare(b.startAt));
    return { ok: true, data: { ...row } };
  }
  try {
    const { data } = await requestJson<ArtistEvent>(
      `/api/me/events/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    );
    return { ok: true, data: normalizeEvent(data) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotSaveEvent'),
    };
  }
}

export async function deleteEvent(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const { mockEvents } = await import('./events-fixtures');
    const idx = mockEvents.findIndex((e) => e.id === id);
    if (idx >= 0) {
      mockEvents.splice(idx, 1);
    }
    return { ok: true };
  }
  try {
    await requestJson(`/api/me/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotDeleteEvent'),
    };
  }
}

export type ChannelEventsScope = 'upcoming' | 'past';

/** Channel calendar events (`GET /api/channels/:slug/events?scope=`). */
export async function fetchChannelEvents(
  slug: string,
  opts?: { scope?: ChannelEventsScope; limit?: number },
): Promise<{
  data: ArtistEvent[];
  meta: FetchMeta;
}> {
  const scope = opts?.scope ?? 'upcoming';
  const limit = opts?.limit;
  if (isForceMock()) {
    const { mockEvents } = await import('./events-fixtures');
    const now = new Date().toISOString();
    const base = mockEvents.filter((e) => e.status !== 'DRAFT');
    const fromFixture = mockFixture('channelEvents', base, slug).map(
      normalizeEvent,
    );
    const filtered = fromFixture.filter((e) =>
      scope === 'upcoming' ? e.startAt >= now : e.startAt < now,
    );
    const ordered =
      scope === 'upcoming'
        ? [...filtered].sort((a, b) => a.startAt.localeCompare(b.startAt))
        : [...filtered].sort((a, b) => b.startAt.localeCompare(a.startAt));
    const data =
      limit != null
        ? ordered.slice(0, Math.max(1, Math.min(50, limit)))
        : ordered;
    return {
      data,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const params = new URLSearchParams({ scope });
    if (limit != null) {
      params.set('limit', String(limit));
    }
    const { data } = await requestJson<ArtistEvent[]>(
      `/api/channels/${encodeURIComponent(slug)}/events?${params}`,
    );
    return {
      data: Array.isArray(data) ? data.map(normalizeEvent) : [],
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}
