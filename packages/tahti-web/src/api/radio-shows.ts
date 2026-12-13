import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from './client';
import { getJson, mutate, sendJson } from './http';
import { failMeta, isForceMock } from './mode';
import type { RadioShowOnAir } from './types';

export type RadioShowSlot = {
  /** 0 = Monday … 6 = Sunday, Europe/Helsinki. */
  dayOfWeek: number;
  startMinute: number;
  durationMinutes: number;
};

export type RadioShowAiring = {
  showId: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  startsAt: string;
  endsAt: string | null;
};

export type RadioShowSummary = {
  id: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  slots: RadioShowSlot[];
};

export type RadioShows = {
  onAir: RadioShowOnAir | null;
  upcoming: RadioShowAiring[];
  shows: RadioShowSummary[];
};

export type AdminRadioShow = RadioShowSummary & {
  soundIds: string[];
  genres: string[];
  tags: string[];
  bpmMin: number | null;
  bpmMax: number | null;
  tracks: Array<{ id: string; title: string; artistName: string }>;
};

export type AdminRadioShowInput = {
  name: string;
  description: string | null;
  coverUrl: string | null;
  soundIds: string[];
  genres: string[];
  tags: string[];
  bpmMin: number | null;
  bpmMax: number | null;
  slots: RadioShowSlot[];
};

export type StationPlay = {
  title: string | null;
  artist: string | null;
  playedAt: string;
};

const EMPTY_SHOWS: RadioShows = { onAir: null, upcoming: [], shows: [] };

let mockShows: AdminRadioShow[] = [];

function mockAirings(now: Date): RadioShowAiring[] {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return mockShows
    .flatMap((show) =>
      show.slots.map((slot) => {
        const start = new Date(monday);
        start.setDate(start.getDate() + slot.dayOfWeek);
        start.setMinutes(slot.startMinute);
        if (start.getTime() <= now.getTime()) {
          start.setDate(start.getDate() + 7);
        }
        return {
          showId: show.id,
          name: show.name,
          description: show.description,
          coverUrl: show.coverUrl,
          startsAt: start.toISOString(),
          endsAt: new Date(
            start.getTime() + slot.durationMinutes * 60_000,
          ).toISOString(),
        };
      }),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Tahti Radio's named shows: the one on air, the next airings and the
 * weekly slots. Empty when the API has none (or is older than shows). */
export async function fetchRadioShows(): Promise<RadioShows> {
  if (isForceMock()) {
    return {
      onAir: null,
      upcoming: mockAirings(new Date()),
      shows: mockShows.map(({ id, name, description, coverUrl, slots }) => ({
        id,
        name,
        description,
        coverUrl,
        slots,
      })),
    };
  }
  try {
    return (await getJson<RadioShows>('/api/v1/radio/shows')) ?? EMPTY_SHOWS;
  } catch {
    return EMPTY_SHOWS;
  }
}

/** What an internet station's programme page reported over the last week,
 * newest first. Empty for stations Tahti cannot read. */
export async function fetchStationHistory(
  programmingUrl: string,
): Promise<StationPlay[]> {
  if (isForceMock()) {
    return [];
  }
  try {
    const data = await getJson<{ plays: StationPlay[] }>(
      `/api/v1/internet-radio/history?url=${encodeURIComponent(programmingUrl)}`,
    );
    return data?.plays ?? [];
  } catch {
    return [];
  }
}

export type StationProgramme = {
  title: string;
  startsAt: string;
  endsAt: string | null;
  url: string | null;
};

/** The station's next programmes from its own schedule feed; empty when
 * Tahti cannot read one for this station. */
export async function fetchStationComingUp(
  programmingUrl: string,
): Promise<StationProgramme[]> {
  if (isForceMock()) {
    return [];
  }
  try {
    const data = await getJson<{ programmes: StationProgramme[] }>(
      `/api/v1/internet-radio/coming-up?url=${encodeURIComponent(programmingUrl)}`,
    );
    return data?.programmes ?? [];
  } catch {
    return [];
  }
}

export async function fetchAdminRadioShows(): Promise<{
  data: AdminRadioShow[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: mockShows,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const data = await getJson<{ shows: AdminRadioShow[] }>(
      '/api/admin/tahti-radio/shows',
    );
    return {
      data: (data.shows ?? []).map((show) => ({
        ...show,
        tags: show.tags ?? [],
        bpmMin: show.bpmMin ?? null,
        bpmMax: show.bpmMax ?? null,
      })),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function saveAdminRadioShow(
  input: AdminRadioShowInput,
  id?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    const show: AdminRadioShow = {
      id: id ?? `mock-show-${Date.now()}`,
      tracks: [],
      ...input,
    };
    mockShows = id
      ? mockShows.map((item) => (item.id === id ? show : item))
      : [...mockShows, show];
    return { ok: true };
  }
  try {
    await sendJson(
      id
        ? `/api/admin/tahti-radio/shows/${encodeURIComponent(id)}`
        : '/api/admin/tahti-radio/shows',
      id ? 'PUT' : 'POST',
      input,
    );
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message
          ? err.message
          : i18n.t('web:apiErrors.updateFailed'),
    };
  }
}

export async function deleteAdminRadioShow(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    mockShows = mockShows.filter((show) => show.id !== id);
    return { ok: true };
  }
  return mutate(
    `/api/admin/tahti-radio/shows/${encodeURIComponent(id)}`,
    'DELETE',
  );
}
