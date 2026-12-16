// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MediaArtworkDefaultProvider } from '@tahti-player/ui';

import type { UpcomingEvent } from '../../api/upcoming-events';
import { clearSnapshots } from '../../lib/useSnapshotFetch';
import { useEventBrowseStore } from '../../stores/eventBrowseStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { UpcomingEventsStrip } from './UpcomingEventsRow';
import { WidgetCard } from './WidgetCard';

function event(
  id: string,
  title: string,
  patch: Partial<UpcomingEvent> = {},
): UpcomingEvent {
  return {
    id,
    title,
    description: null,
    place: 'Kuudes Linja',
    location: 'Helsinki',
    eventUrl: null,
    startAt: '2030-05-04T18:00:00.000Z',
    gallery: [],
    artistDisplayName: 'Night Owls',
    artistUsername: 'night-owls',
    channelSlug: 'night-owls',
    avatarUrl: null,
    ...patch,
  };
}

const withBanner = event('evt-1', 'Album release show', {
  imageUrl: 'https://media.example/banner.jpg',
});
const noBanner = event('evt-2', 'Boathouse session', {
  place: 'Boathouse',
  location: 'Lappeenranta',
  venue: { id: 'v1', slug: 'kaiku', name: 'Kaiku', city: 'Helsinki' },
});

function withDefaultArtwork(ui: React.ReactNode) {
  return (
    <MediaArtworkDefaultProvider value={(seed) => `/artwork/${seed}.webp`}>
      {ui}
    </MediaArtworkDefaultProvider>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  clearSnapshots();
  useEventBrowseStore.setState({ items: null, arrival: null });
});

describe('UpcomingEventsStrip', () => {
  it('shows one event poster at a time and opens it, with a way to all events', async () => {
    const { router } = await renderWithRouter(
      withDefaultArtwork(
        <UpcomingEventsStrip events={[withBanner, noBanner]} />,
      ),
      { paths: ['/events/$eventId', '/discover'] },
    );

    const carousel = screen.getByTestId('upcoming-events');
    expect(within(carousel).getByText('Album release show')).toBeVisible();
    expect(within(carousel).getByText('Kuudes Linja, Helsinki')).toBeVisible();
    expect(within(carousel).queryByText('Boathouse session')).toBeNull();
    expect(
      screen.getByRole('link', { name: 'See all events' }),
    ).toHaveAttribute('href', '/discover?tab=events');

    fireEvent.click(screen.getByText('Album release show'));
    expect(router.state.location.pathname).toBe('/events/evt-1');
  });

  it('switches to only the events on today', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2030, 4, 4, 12, 0));
    try {
      const tonight = event('evt-t', 'Tonight show', {
        startAt: new Date(2030, 4, 4, 21, 0).toISOString(),
      });
      const nextWeek = event('evt-w', 'Next week show', {
        startAt: new Date(2030, 4, 11, 21, 0).toISOString(),
      });
      await renderWithRouter(
        withDefaultArtwork(
          <UpcomingEventsStrip events={[nextWeek, tonight]} maxEvents={1} />,
        ),
        { paths: ['/events/$eventId', '/discover'] },
      );

      const carousel = () => screen.getByTestId('upcoming-events');
      expect(within(carousel()).getByText('Next week show')).toBeVisible();

      fireEvent.click(screen.getByRole('switch', { name: 'Today only' }));
      expect(within(carousel()).getByText('Tonight show')).toBeVisible();
      expect(screen.queryByText('Next week show')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('says so when nothing is on today', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2030, 4, 1, 12, 0));
    try {
      await renderWithRouter(
        withDefaultArtwork(<UpcomingEventsStrip events={[withBanner]} />),
        { paths: ['/events/$eventId', '/discover'] },
      );
      fireEvent.click(screen.getByRole('switch', { name: 'Today only' }));
      expect(screen.getByText('Nothing on today.')).toBeVisible();
      expect(screen.queryByTestId('upcoming-events')).toBeNull();
      expect(
        screen.getByRole('link', { name: 'See all events' }),
      ).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it('is the body of the upcoming-events Discover widget', async () => {
    await renderWithRouter(
      withDefaultArtwork(
        <WidgetCard
          id="upcoming-events"
          title="Upcoming events"
          loading={false}
          items={[]}
          events={[withBanner]}
          emptyMessage="No upcoming events yet."
          canMoveUp={false}
          canMoveDown={false}
          onMove={() => {}}
          onRemove={() => {}}
        />,
      ),
      { paths: ['/events/$eventId', '/discover'] },
    );

    expect(
      screen.getByRole('heading', { name: 'Upcoming events' }),
    ).toBeVisible();
    expect(screen.getByTestId('upcoming-events')).toHaveTextContent(
      'Album release show',
    );
    expect(screen.queryByText('No upcoming events yet.')).toBeNull();
  });
});
