import type {
  AiDjPromptTemplate,
  AiDjSegment,
  AiDjSegmentKind,
  AiDjSegmentStatus,
  AiDjSettings,
  SongRequest,
  StationLibraryTrack,
} from './ai-dj';

const settings: AiDjSettings = {
  enabled: false,
  chattiness: 1,
  stationSlugs: ['tahti-radio'],
  languages: ['en'],
  requireReview: true,
  requestsOpen: false,
  availableStations: [
    { slug: 'tahti-radio', name: 'Tahti Radio' },
    { slug: 'tahti-selects', name: 'Tahti Selects' },
  ],
  backendConfigured: true,
  updatedAt: null,
};

function mockSegment(
  id: string,
  kind: AiDjSegmentKind,
  status: AiDjSegmentStatus,
  text: string,
  extra: Partial<AiDjSegment> = {},
): AiDjSegment {
  return {
    id,
    channelSlug: 'tahti-radio',
    kind,
    language: 'en',
    text,
    facts: {},
    status,
    rejectReason: null,
    targetSoundTitle: null,
    renderStatus: status === 'APPROVED' ? 'READY' : null,
    audioUrl: null,
    durationSec: status === 'APPROVED' ? 7 : null,
    expiresAt: '2026-12-14T12:00:00.000Z',
    createdAt: '2026-12-07T12:00:00.000Z',
    reviewedAt: null,
    ...extra,
  };
}

const segments: AiDjSegment[] = [
  mockSegment(
    'seg-1',
    'TRACK_INTRO',
    'PENDING_REVIEW',
    'Next up, Atmos by Yani & Ho. Find more of their music at tahti dot live slash u slash yaniho.',
    {
      targetSoundTitle: 'Atmos',
      facts: { title: 'Atmos', artist: 'Yani & Ho' },
    },
  ),
  mockSegment(
    'seg-2',
    'EVENTS',
    'PENDING_REVIEW',
    'Coming up: Kaiku Collective plays Kuudes Linja in Helsinki on December 12th.',
    {
      facts: {
        shows: [
          {
            title: 'Kaiku Collective',
            venue: 'Kuudes Linja',
            date: '2026-12-12',
          },
        ],
      },
    },
  ),
  mockSegment(
    'seg-3',
    'STATION_ID',
    'APPROVED',
    'You are listening to Tahti Radio: listener-supported, no ads. Join us at tahti dot live slash join.',
  ),
  mockSegment(
    'seg-4',
    'NEW_RELEASES',
    'FAILED',
    'Hear every new release at tahti dot live slash releases.',
    { rejectReason: 'Names a link that is not in the facts: releases' },
  ),
];

export const AI_DJ_MOCK_TEMPLATE =
  'Introduce the next track in one or two sentences. Facts: {facts}';

const templates: AiDjPromptTemplate[] = (
  [
    'TRACK_INTRO',
    'NEW_RELEASES',
    'EVENTS',
    'ARTIST_FACT',
    'STATION_ID',
    'REQUEST',
  ] as const
).flatMap((kind) =>
  (['en', 'fi'] as const).map((language) => ({
    kind,
    language,
    body: AI_DJ_MOCK_TEMPLATE,
    tone:
      language === 'fi'
        ? 'Lämmin, lyhyt ja selkeä.'
        : 'Warm, brief and plain-spoken.',
    isDefault: true,
    updatedAt: null,
  })),
);

export const AI_DJ_MOCK_LIBRARY: StationLibraryTrack[] = [
  {
    id: 'arch-sub-1',
    title: 'Night Drive',
    artistName: 'Aurora Static',
    durationSec: 214,
  },
  {
    id: 'arch-sub-2',
    title: 'Atmos',
    artistName: 'Yani & Ho',
    durationSec: 302,
  },
  {
    id: 'arch-sub-3',
    title: 'Harbour Lights',
    artistName: 'Kaiku Collective',
    durationSec: 251,
  },
];

/** Mutable VITE_FORCE_MOCK state for the AI DJ admin, opt-out and requests. */
export const aiDjMock: {
  settings: AiDjSettings;
  segments: AiDjSegment[];
  templates: AiDjPromptTemplate[];
  optOut: boolean;
  requests: SongRequest[];
} = { settings, segments, templates, optOut: false, requests: [] };
