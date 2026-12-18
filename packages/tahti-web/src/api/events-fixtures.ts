import type { CalendarEvent, EventInvite } from './event-calendar';
import {
  normalizeEvent,
  type ArtistEvent,
  type ArtistEventGalleryImage,
  type ArtistEventParticipant,
  type ArtistEventVisibility,
} from './events';

const mockBase = {
  ticketUrl: null,
  imageUrl: null,
  endAt: null,
  timezone: null,
  venue: null,
  visibility: 'PUBLIC' as ArtistEventVisibility,
  status: 'PUBLISHED' as const,
  publishedAt: '2026-08-01T10:00:00.000Z',
  participants: [] as ArtistEventParticipant[],
  gallery: [] as ArtistEventGalleryImage[],
};

function presetUrl(n: number): string {
  return `/artwork-presets/artwork-${String(n).padStart(2, '0')}.webp`;
}

export const mockEventGallery: ArtistEventGalleryImage[] = [
  { url: presetUrl(3), caption: 'Doors open - the queue reached the corner' },
  { url: presetUrl(7), caption: 'Modular rig during the opening set' },
  {
    url: presetUrl(10),
    caption: 'Northern Signals joined for the closing track',
  },
  { url: presetUrl(12), caption: '' },
  { url: presetUrl(14), caption: 'Crowd after the encore' },
];

export const mockEvents: ArtistEvent[] = [
  {
    ...mockBase,
    id: 'evt-mock-1',
    title: 'Album release show',
    description:
      'Live debut of the full "Polar Static" record, played start to finish with the modular rig that built it. Doors 18:00, set starts 19:30. Limited-run cassette on sale at the door.',
    place: 'Northern Lights Hall',
    location: 'Helsinki, Finland',
    eventUrl: null,
    startAt: '2026-09-05T18:00:00.000Z',
  },
  {
    ...mockBase,
    id: 'evt-mock-2',
    title: 'Late-night broadcast + open studio',
    description:
      'A rare in-person edition of the Thursday show — recorded live in front of an audience, includes a Q&A on the tape-warp bass chain between sets. BYO headphones for the silent-disco closer.',
    place: 'Kuudes Linja',
    location: 'Helsinki, Finland',
    eventUrl: 'https://kuudeslinja.fi/events/midnight-cartography',
    ticketUrl: 'https://tickets.example/kuudes-linja',
    gallery: mockEventGallery,
    startAt: '2026-09-19T21:00:00.000Z',
    endAt: '2026-09-20T02:00:00.000Z',
    timezone: 'Europe/Helsinki',
    venue: {
      id: 'venue-1',
      slug: 'kuudes-linja',
      name: 'Kuudes Linja',
      city: 'Helsinki',
    },
    participants: [
      {
        username: 'northern-signals',
        displayName: 'Northern Signals',
        avatarUrl: null,
        channelSlug: 'northern-signals',
        role: 'PERFORMER',
        status: 'ACCEPTED',
      },
      {
        username: 'yaniho',
        displayName: 'Yaniho',
        avatarUrl: null,
        channelSlug: null,
        role: 'GUEST',
        status: 'PENDING',
      },
    ],
  },
  {
    ...mockBase,
    id: 'evt-mock-3',
    title: 'Boathouse Sessions — audience recording',
    description:
      'Quarterly in-person edition of the boathouse improv sessions. Bring a chair; seating is on the dock. Set list is fully improvised and never repeated — this one will be pressed for Vol. 2.',
    place: 'Saimaa Boathouse Studio',
    location: 'Lappeenranta, Finland',
    eventUrl: null,
    startAt: '2026-08-22T17:00:00.000Z',
  },
  {
    ...mockBase,
    id: 'evt-mock-4',
    title: 'Loop Diary release cypher',
    description:
      'All six Kaiku Collective producers on one bill, each playing the beat they contributed to Loop Diary before joining a closing group freestyle. All ages until 22:00, 18+ after.',
    place: 'Vanha Kutomo',
    location: 'Turku, Finland',
    eventUrl: 'https://vanhakutomo.fi/kaiku-loop-diary',
    startAt: '2026-10-03T19:00:00.000Z',
  },
  {
    ...mockBase,
    id: 'evt-mock-5',
    title: 'All-night analog stream',
    description:
      'Monthly all-night synth broadcast for the arcade crowd — six hours, no laptops, tape-to-tape only. Streamed live on the channel with an in-person watch party at the venue bar.',
    place: 'Pelikonepelastus Arcade Bar',
    location: 'Tampere, Finland',
    eventUrl: null,
    startAt: '2026-08-29T20:00:00.000Z',
    status: 'CANCELLED',
  },
  {
    ...mockBase,
    id: 'evt-mock-6',
    title: 'Forest Cover — outdoor listening session',
    description:
      'An acoustic set recorded and played back the same evening, outdoors near the recording location. Weather-dependent; bring a blanket. Free entry, donations to the local trail fund.',
    place: 'Nuuksio National Park — Haukkalampi',
    location: 'Espoo, Finland',
    eventUrl: null,
    startAt: '2026-09-12T16:30:00.000Z',
    visibility: 'FANS',
  },
  {
    ...mockBase,
    id: 'evt-mock-7',
    title: 'Winter residency showcase',
    description:
      "End-of-residency showcase featuring three of this season's Northern Lights guest artists, closing with a joint ambient set built during the residency's final week.",
    place: 'Rovaniemi Cultural House Korundi',
    location: 'Rovaniemi, Finland',
    eventUrl: 'https://korundi.fi/tahti-residency-2026',
    startAt: '2026-11-14T19:00:00.000Z',
    status: 'DRAFT',
    publishedAt: null,
  },
];

/** The fixed mock dates were written around mid-September 2026; shifting by
 * the same offset keeps their spacing and leaves some upcoming and some past
 * whatever the date. */
const MOCK_EVENTS_WRITTEN_AT = Date.UTC(2026, 8, 15);

export function mockEventsAroundNow(): ArtistEvent[] {
  const offset = Date.now() - MOCK_EVENTS_WRITTEN_AT;
  const shift = (iso: string | null) =>
    iso ? new Date(new Date(iso).getTime() + offset).toISOString() : iso;
  return mockEvents.map((event) => ({
    ...event,
    startAt: shift(event.startAt) ?? event.startAt,
    endAt: shift(event.endAt),
  }));
}

const MOCK_HOST = {
  artistDisplayName: 'Demo Artist',
  artistUsername: 'demo',
  channelSlug: 'demo',
  avatarUrl: null,
};

const DAY = 86_400_000;

/** Banners for the public mock listing by event id; the rest keep none so
 * the default artwork shows too. */
const MOCK_BANNERS: Record<string, string> = {
  'evt-mock-1': '/artwork-presets/artwork-05.webp',
  'evt-mock-2': '/artwork-presets/artwork-11.webp',
  'evt-mock-4': '/artwork-presets/artwork-16.webp',
};

/** 19:00 on the 1st of the current month, so the mock calendar's current
 * month is never empty (the other rows sit 2+ days ahead of now). */
function monthOpenerStart(now: number): Date {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), 1, 19, 0, 0);
}

export function mockCalendarRows(): CalendarEvent[] {
  const base = Date.now();
  const shifted = mockEvents.map((event, index) => {
    const startAt = new Date(base + (index * 4 + 2) * DAY).toISOString();
    return {
      ...event,
      ...MOCK_HOST,
      imageUrl: MOCK_BANNERS[event.id] ?? event.imageUrl,
      startAt,
      endAt: null,
    };
  });
  return [
    ...shifted,
    {
      ...normalizeEvent({
        id: 'evt-mock-guest',
        title: 'Aurora Drift b2b Northern Lights',
        description: 'Back-to-back closing set on the roof terrace.',
        place: 'Kaiku',
        location: 'Helsinki, Finland',
        position: { lat: 60.18338, lng: 24.95886 },
        startAt: new Date(base + 3 * DAY).toISOString(),
        status: 'PUBLISHED',
        imageUrl: '/artwork-presets/artwork-09.webp',
        gallery: mockEventGallery,
      }),
      artistDisplayName: 'Northern Lights',
      artistUsername: 'northern-lights',
      channelSlug: 'northern-lights',
      avatarUrl: null,
    },
    {
      ...normalizeEvent({
        id: 'evt-mock-city-listing',
        title: 'Helsinki Philharmonic: New Year concert',
        description:
          'Lähde: Helsingin kaupungin tapahtumarajapinta (Linked Events), CC BY 4.0.',
        place: 'Musiikkitalo',
        location: 'Helsinki',
        position: { lat: 60.17322, lng: 24.93296 },
        eventUrl: 'https://tapahtumat.hel.fi/fi/events/helsinki:mock',
        startAt: new Date(base + 5 * DAY).toISOString(),
        status: 'PUBLISHED',
        imageUrl: '/artwork-presets/artwork-07.webp',
        importedFrom: 'linkedevents-helsinki',
      }),
      artistDisplayName: 'Tahti',
      artistUsername: 'tahti',
      channelSlug: null,
      avatarUrl: null,
    },
    {
      ...normalizeEvent({
        id: 'evt-mock-month-opener',
        title: 'Month opener at Kaiku',
        description: 'Monthly club night that opens the calendar month.',
        place: 'Kaiku',
        location: 'Helsinki, Finland',
        startAt: monthOpenerStart(base).toISOString(),
        status: 'PUBLISHED',
        imageUrl: null,
      }),
      ...MOCK_HOST,
    },
  ];
}

export const mockInvites: EventInvite[] = [
  {
    event: normalizeEvent({
      id: 'evt-invite-1',
      title: 'Kaiku Collective night',
      description: 'Six producers, one long night.',
      place: 'Vanha Kutomo',
      location: 'Turku, Finland',
      startAt: '2026-12-05T19:00:00.000Z',
      status: 'PUBLISHED',
    }),
    host: {
      username: 'kaiku-collective',
      displayName: 'Kaiku Collective',
      channelSlug: 'kaiku-collective',
    },
    role: 'PERFORMER',
    status: 'PENDING',
  },
];
