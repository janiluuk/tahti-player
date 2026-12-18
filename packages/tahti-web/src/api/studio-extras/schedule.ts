import { webT } from '../../lib/webT';
import type { FetchMeta } from '.././client';
import { failMeta, isStudioMock } from '.././mode';
import { requestJson } from '.././request-json';
import { mockFixture } from '../lazy-mock/mock-overrides';

export type ChannelSchedule = {
  nextBroadcastAt: string | null;
  nextBroadcastNote: string | null;
  nextBroadcastShowType?: 'LIVE_SET' | 'TALK' | null;
  nextBroadcastShowId?: string | null;
  nextBroadcastMode?: 'SINGLE' | 'SERIES' | null;
  nextBroadcastDescription?: string | null;
  nextBroadcastCoverUrl?: string | null;
  nextBroadcastDurationHours?: 1 | 2 | null;
};

export type UpcomingBroadcast = {
  id: string;
  startAt: string;
  title: string;
  episodeNumber: number | null;
  showType: 'LIVE_SET' | 'TALK';
  visibility: 'PUBLIC' | 'FAN_ONLY';
  venue: string | null;
  location: string | null;
  /** The show series this occurrence belongs to — already returned by the
   * API as `seriesId`; link to the show by this instead of matching by
   * title (titles aren't unique and the lookup used to be a per-item scan). */
  showId: string;
};

/** Wire shape from GET /api/me/channel/show-series's `scheduledShows` —
 * see ScheduledLiveShowViewSchema in @tahti/shared. */
type WireScheduledLiveShow = Omit<UpcomingBroadcast, 'showId'> & {
  seriesId: string;
};

export type ProgrammeItem = {
  id: string;
  title: string;
  status: string;
  contentType?: string | null;
  durationSec: number | null;
  isFallback: boolean;
  fallbackOrder: number | null;
  /** Set for EMBED_ONLY items (hearthis.at, Mixcloud, Spotify, Bandcamp) —
   * Tahti holds no audio file for these, only a provider widget, so they
   * cannot play unattended in a 24/7 rotation and should never be offered
   * as rotation candidates. */
  embedProvider?:
    'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI' | null;
};

export type ProgrammeView = {
  fallbackMode: 'shuffle' | 'ordered';
  fallbackEnabled: boolean;
  fallbackAutoEnroll: boolean;
  announcementsEnabled: boolean;
  items: ProgrammeItem[];
  /** The channel owner's release tracks, `soundId` set once in rotation. */
  library?: ProgrammeLibraryTrack[];
};

export type ProgrammeLibraryTrack = {
  releaseTrackId: string;
  releaseId: string;
  releaseTitle: string;
  trackTitle: string;
  durationSec: number | null;
  soundId: string | null;
};

let mockScheduleCache: ChannelSchedule | null = null;
function getMockSchedule(): ChannelSchedule {
  mockScheduleCache ??= {
    nextBroadcastAt: new Date(Date.now() + 3 * 24 * 3600_000).toISOString(),
    nextBroadcastNote: 'Mock Friday set',
    nextBroadcastShowType: 'LIVE_SET',
    nextBroadcastMode: 'SERIES',
    nextBroadcastDescription: 'A two-hour northern lights session.',
    nextBroadcastCoverUrl: null,
    nextBroadcastDurationHours: 2,
  };
  return mockScheduleCache;
}

let mockProgrammeCache: ProgrammeView | null = null;
function getMockProgramme(): ProgrammeView {
  mockProgrammeCache ??= {
    fallbackMode: 'shuffle',
    fallbackEnabled: true,
    fallbackAutoEnroll: true,
    announcementsEnabled: true,
    items: [
      {
        id: 'arch-mock-1',
        title: 'Northern Lights — Live Set',
        status: 'READY',
        durationSec: 3720,
        isFallback: true,
        fallbackOrder: 0,
      },
    ],
  };
  return mockProgrammeCache;
}

export async function fetchChannelSchedule(): Promise<{
  data: ChannelSchedule;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    return {
      data: { ...getMockSchedule() },
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<ChannelSchedule>(
      '/api/me/channel/schedule',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return {
      data: { nextBroadcastAt: null, nextBroadcastNote: null },
      meta: failMeta(err),
    };
  }
}

export async function patchChannelSchedule(
  patch: Partial<ChannelSchedule>,
): Promise<{ ok: true; data: ChannelSchedule } | { ok: false; error: string }> {
  if (isStudioMock()) {
    mockScheduleCache = { ...getMockSchedule(), ...patch };
    return { ok: true, data: { ...mockScheduleCache } };
  }
  try {
    const { data } = await requestJson<ChannelSchedule>(
      '/api/me/channel/schedule',
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.saveFailed'),
    };
  }
}

export async function fetchUpcomingBroadcasts(): Promise<{
  data: UpcomingBroadcast[];
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const schedule = getMockSchedule();
    const first = schedule.nextBroadcastAt;
    return {
      data: first
        ? [
            {
              id: 'scheduled-mock-1',
              startAt: first,
              title: schedule.nextBroadcastNote ?? 'Next live session',
              episodeNumber: 4,
              showType: 'LIVE_SET',
              visibility: 'PUBLIC',
              venue: null,
              location: 'Helsinki',
              showId: 'show-series-demo',
            },
            {
              id: 'scheduled-mock-2',
              startAt: new Date(
                new Date(first).getTime() + 7 * 24 * 3600_000,
              ).toISOString(),
              title: 'Northern Signals #5',
              episodeNumber: 5,
              showType: 'LIVE_SET',
              visibility: 'PUBLIC',
              venue: null,
              location: null,
              showId: 'show-series-demo',
            },
          ]
        : [],
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data } = await requestJson<{
      scheduledShows?: WireScheduledLiveShow[];
    }>('/api/me/channel/show-series');
    return {
      data: [...(data.scheduledShows ?? [])]
        .map(({ seriesId, ...show }) => ({ ...show, showId: seriesId }))
        .sort(
          (left, right) =>
            new Date(left.startAt).getTime() -
            new Date(right.startAt).getTime(),
        ),
      meta: { source: 'api' },
    };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function fetchProgramme(): Promise<{
  data: ProgrammeView;
  meta: FetchMeta;
}> {
  if (isStudioMock()) {
    const programme = getMockProgramme();
    return {
      data: mockFixture('programme', {
        ...programme,
        items: [...programme.items],
      }),
      meta: { source: 'mock' },
    };
  }
  try {
    const { data } = await requestJson<ProgrammeView>(
      '/api/me/channel/programme',
    );
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return {
      data: {
        fallbackMode: 'shuffle',
        fallbackEnabled: false,
        fallbackAutoEnroll: false,
        announcementsEnabled: false,
        items: [],
      },
      meta: failMeta(err),
    };
  }
}

export type ProgrammeItemPatch = {
  soundId: string;
  isFallback: boolean;
  fallbackOrder?: number;
};

export async function patchProgramme(
  patch: Partial<
    Pick<
      ProgrammeView,
      | 'fallbackMode'
      | 'fallbackEnabled'
      | 'fallbackAutoEnroll'
      | 'announcementsEnabled'
    >
  > & { items?: ProgrammeItemPatch[] },
): Promise<{ ok: true; data: ProgrammeView } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const current = getMockProgramme();
    mockProgrammeCache = {
      ...current,
      ...patch,
      items: patch.items
        ? patch.items.map((i, idx) => ({
            id: i.soundId,
            title: `Rotation ${idx + 1}`,
            status: 'READY',
            durationSec: null,
            isFallback: i.isFallback,
            fallbackOrder: i.fallbackOrder ?? idx,
          }))
        : current.items,
    };
    return {
      ok: true,
      data: { ...mockProgrammeCache, items: [...mockProgrammeCache.items] },
    };
  }
  try {
    const { data } = await requestJson<ProgrammeView>(
      '/api/me/channel/programme',
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : webT()('apiErrors.saveFailed'),
    };
  }
}

export async function addReleaseTrackToProgramme(input: {
  releaseTrackId: string;
  title: string;
  durationSec?: number | null;
}): Promise<{ ok: true; data: ProgrammeView } | { ok: false; error: string }> {
  if (isStudioMock()) {
    const current = getMockProgramme();
    const order = current.items.filter((item) => item.isFallback).length;
    mockProgrammeCache = {
      ...current,
      items: [
        ...current.items,
        {
          id: `release-track-${input.releaseTrackId}`,
          title: input.title,
          status: 'READY',
          durationSec: input.durationSec ?? null,
          isFallback: true,
          fallbackOrder: order,
        },
      ],
      library: [
        ...(current.library ?? []).filter(
          (entry) => entry.releaseTrackId !== input.releaseTrackId,
        ),
        {
          releaseTrackId: input.releaseTrackId,
          releaseId: 'mock-release',
          releaseTitle: input.title,
          trackTitle: input.title,
          durationSec: input.durationSec ?? null,
          soundId: `release-track-${input.releaseTrackId}`,
        },
      ],
    };
    return {
      ok: true,
      data: { ...mockProgrammeCache, items: [...mockProgrammeCache.items] },
    };
  }
  try {
    const { data } = await requestJson<ProgrammeView>(
      '/api/me/channel/programme/library',
      {
        method: 'POST',
        body: JSON.stringify({ releaseTrackId: input.releaseTrackId }),
      },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : webT()('apiErrors.couldNotAddToTheRotation'),
    };
  }
}

/** Apply a playlist's archive tracks as the channel 24/7 rotation. */
export async function applyPlaylistToProgramme(
  soundIds: string[],
  opts?: {
    enable?: boolean;
    mode?: 'shuffle' | 'ordered';
    autoEnroll?: boolean;
    announcementsEnabled?: boolean;
  },
): Promise<{ ok: true; data: ProgrammeView } | { ok: false; error: string }> {
  const ids = soundIds.filter(Boolean);
  if (ids.length === 0) {
    return {
      ok: false,
      error: webT()('apiErrors.playlistHasNoArchiveTracksToRotate'),
    };
  }
  return patchProgramme({
    fallbackEnabled: opts?.enable ?? true,
    fallbackMode: opts?.mode ?? 'ordered',
    ...(opts?.autoEnroll !== undefined
      ? { fallbackAutoEnroll: opts.autoEnroll }
      : {}),
    ...(opts?.announcementsEnabled !== undefined
      ? { announcementsEnabled: opts.announcementsEnabled }
      : {}),
    items: ids.map((soundId, fallbackOrder) => ({
      soundId,
      isFallback: true,
      fallbackOrder,
    })),
  });
}

// ── Stats ───────────────────────────────────────────────────────────────────
