// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MediaArtworkDefaultProvider } from '@tahti-player/ui';

import {
  fetchEventCalendar,
  type CalendarEvent,
} from '../../api/event-calendar';
import { normalizeEvent } from '../../api/events';
import { renderWithRouter } from '../../test/renderWithRouter';
import { EventCalendar } from './EventCalendar';

vi.mock('../../api/event-calendar', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/event-calendar')>()),
  fetchEventCalendar: vi.fn(),
}));

function row(
  id: string,
  title: string,
  importedFrom: string | null,
): CalendarEvent {
  return {
    ...normalizeEvent({
      id,
      title,
      place: 'Kaiku',
      location: 'Helsinki',
      startAt: new Date(2030, 5, 14, 20).toISOString(),
      timezone: 'Europe/Helsinki',
    }),
    importedFrom,
    artistDisplayName: 'Tahti',
    artistUsername: 'tahti',
    channelSlug: 'tahti',
    avatarUrl: null,
  };
}

describe('EventCalendar', () => {
  afterEach(() => {
    cleanup();
    vi.mocked(fetchEventCalendar).mockReset();
  });

  it('leaves city calendar listings out of the month it fetches', async () => {
    vi.mocked(fetchEventCalendar).mockResolvedValue({
      data: [
        row('club', 'Basement techno night', 'biletti'),
        row('city', 'Library reading hour', 'linkedevents-helsinki'),
      ],
      meta: { source: 'api' },
    });
    await renderWithRouter(
      <MediaArtworkDefaultProvider value={(seed) => `/artwork/${seed}.webp`}>
        <EventCalendar initialMonth={new Date(2030, 5, 1)} />
      </MediaArtworkDefaultProvider>,
    );
    expect(
      (await screen.findAllByText('Basement techno night')).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText('Library reading hour')).toBeNull();
  });
});
