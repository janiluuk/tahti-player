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
          'Discover → Events → Map: OpenStreetMap tiles, one pin per town sized by its event count, town buttons under the map and the picked town’s events below. Events in no known town are counted, not pinned.',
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
