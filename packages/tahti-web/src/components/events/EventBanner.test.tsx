import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../../api/event-calendar';
import { EventBanner } from './EventBanner';

const event = {
  id: 'evt-1',
  title: 'Carbon Based - The End',
  description: '',
  place: 'Malski',
  location: 'Lahti',
  eventUrl: null,
  ticketUrl: null,
  imageUrl: 'https://cdn.example/banner.jpg',
  startAt: '2030-12-12T18:00:00.000Z',
  endAt: null,
  timezone: null,
  venue: null,
  visibility: 'PUBLIC',
  status: 'PUBLISHED',
  publishedAt: null,
  participants: [],
  gallery: [],
  ticketStatus: 'SOLD_OUT',
  artistDisplayName: 'Tahti',
  artistUsername: 'tahti',
  channelSlug: null,
  avatarUrl: null,
} as CalendarEvent;

describe('EventBanner', () => {
  it('opens the banner full screen with the event’s essentials over it', () => {
    render(<EventBanner event={event} shape={null} />);
    expect(screen.getByTestId('event-hero')).toHaveAttribute(
      'data-shape',
      'wide',
    );
    fireEvent.click(screen.getByTestId('event-banner-open'));
    const overlay = screen.getByTestId('image-lightbox-overlay');
    expect(within(overlay).getByText('Carbon Based - The End')).toBeVisible();
    expect(within(overlay).getByText('Malski, Lahti')).toBeVisible();
    expect(within(overlay).getByText('Sold out')).toBeVisible();
  });

  it('shows a tall banner whole at its own shape', () => {
    render(
      <EventBanner
        event={event}
        shape={{ width: 800, height: 1200, portrait: true }}
      />,
    );
    const hero = screen.getByTestId('event-hero');
    expect(hero).toHaveAttribute('data-shape', 'portrait');
    expect(
      (hero.firstElementChild as HTMLElement).style.getPropertyValue(
        '--banner-ratio',
      ),
    ).toBe('800 / 1200');
  });

  it('places the event facts over the banner on wide pictures', () => {
    render(
      <EventBanner
        event={event}
        shape={{ width: 1600, height: 900, portrait: false }}
        footer={<p>Event facts</p>}
      />,
    );
    expect(screen.getByTestId('event-hero-footer')).toHaveTextContent(
      'Event facts',
    );
  });

  it('has nothing to open without a banner', () => {
    render(<EventBanner event={{ ...event, imageUrl: null }} shape={null} />);
    expect(screen.queryByTestId('event-banner-open')).toBeNull();
  });
});
