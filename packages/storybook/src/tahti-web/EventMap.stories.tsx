import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CalendarEvent } from '@tahti-web/api/event-calendar';
import { EventMap } from '@tahti-web/components/events/EventMap';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';

const event = (id: string, title: string, location: string) =>
  ({
    id,
    title,
    location,
    place: null,
    venue: null,
    startAt: '2030-06-12T18:00:00.000Z',
    endAt: null,
  }) as unknown as CalendarEvent;

const EVENTS = [
  event('evt-1', 'Aurora Drift live', 'Helsinki, Finland'),
  event('evt-2', 'Kaiku club night', 'Helsingfors'),
  event('evt-3', 'Tampere techno', 'Tampere'),
  event('evt-4', 'Online stream', 'Online'),
];

const meta: Meta<typeof EventMap> = {
  title: 'Tahti/Events/EventMap',
  component: EventMap,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Discover → Events → Map: OpenStreetMap tiles, one pin per venue when the event knows where it happens (else per town) sized by its event count, buttons for the busiest places under the map and the picked place’s events below. Events with no known place are counted, not pinned.',
      },
    },
  },
  args: {
    events: EVENTS,
    renderEvent: (item: CalendarEvent) => <p>{item.title}</p>,
  },
  decorators: [withTahtiRouter('/discover?tab=events&view=map')],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const TownsWithEvents: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByTestId('event-map-place')).toBeNull();
    await userEvent.click(await canvas.findByTestId('event-map-show-venues'));
    const places = await canvas.findAllByTestId('event-map-place');
    await expect(places[0]).toHaveTextContent('Helsinki: 2 events');
    await expect(canvas.getByTestId('event-map-unplaced')).toHaveTextContent(
      '1 event has no known town',
    );
    await userEvent.click(places[1]);
    await waitFor(() =>
      expect(canvas.getByText('Tampere techno')).toBeVisible(),
    );
  },
};

export const VenuesWithPositions: Story = {
  args: {
    events: [
      {
        ...event('evt-5', 'Tavastia gig', 'Helsinki'),
        place: 'Tavastia',
        position: { lat: 60.16862, lng: 24.93136 },
      } as CalendarEvent,
      {
        ...event('evt-6', 'Tavastia late show', 'Helsinki'),
        place: 'Tavastia',
        position: { lat: 60.16862, lng: 24.93136 },
      } as CalendarEvent,
      {
        ...event('evt-7', 'Kaiku club night', 'Helsinki'),
        place: 'Kaiku',
        position: { lat: 60.18338, lng: 24.95886 },
      } as CalendarEvent,
      event('evt-8', 'Tampere techno', 'Tampere'),
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByTestId('event-map-show-venues'));
    const places = await canvas.findAllByTestId('event-map-place');
    await expect(places.map((place) => place.textContent)).toEqual([
      'Tavastia: 2 events',
      'Kaiku: 1 event',
      'Tampere: 1 event',
    ]);
  },
};

/** On a wide screen a clicked spot's events open beside the map; on a
 * narrower one they list under it. */
export const ClickedSpotList: Story = {
  args: VenuesWithPositions.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByTestId('event-map-show-venues'));
    const [, kaiku] = await canvas.findAllByTestId('event-map-place');
    await userEvent.click(kaiku!);
    const list = await canvas.findByTestId('event-map-list');
    await expect(within(list).getByText('Kaiku club night')).toBeVisible();
    const side = canvas.queryByTestId('event-map-side');
    if (window.matchMedia('(min-width: 1280px)').matches) {
      await expect(side).toContainElement(list);
      await userEvent.click(canvas.getByTestId('event-map-side-close'));
      await waitFor(() =>
        expect(canvas.queryByTestId('event-map-side')).toBeNull(),
      );
    } else {
      await expect(side).toBeNull();
    }
  },
};

/** Hovering a pin previews that place's events, grouped by day. */
export const HoverPreview: Story = {
  args: {
    events: [
      {
        ...event('evt-9', 'Tavastia gig', 'Helsinki'),
        place: 'Tavastia',
        position: { lat: 60.16862, lng: 24.93136 },
      } as CalendarEvent,
      {
        ...event('evt-10', 'Tavastia late show', 'Helsinki'),
        place: 'Tavastia',
        startAt: '2030-06-13T20:00:00.000Z',
        position: { lat: 60.16862, lng: 24.93136 },
      } as CalendarEvent,
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    let pin: Element | null = null;
    await waitFor(() => {
      pin = canvasElement.querySelector('.tahti-event-map-pin');
      expect(pin).not.toBeNull();
    });
    await userEvent.hover(pin!);
    const preview = await canvas.findByTestId('event-map-preview');
    await expect(
      within(preview).getByRole('link', { name: 'Tavastia gig' }),
    ).toHaveAttribute('href', '/events/evt-9');
    await expect(preview.querySelectorAll(':scope > ul > li')).toHaveLength(2);
  },
};
