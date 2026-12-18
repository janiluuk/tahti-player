import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CalendarEvent } from '@tahti-web/api/event-calendar';
import { mockEvents } from '@tahti-web/api/events-fixtures';
import { EventCalendar } from '@tahti-web/components/events/EventCalendar';
import { expect, userEvent, within } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';

const calendarEvents: CalendarEvent[] = mockEvents.slice(0, 2).map((event) => ({
  ...event,
  artistDisplayName: 'Demo Artist',
  artistUsername: 'demo',
  channelSlug: 'demo',
  avatarUrl: null,
}));

const meta: Meta<typeof EventCalendar> = {
  title: 'Tahti/Events/EventCalendar',
  component: EventCalendar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Discover → Events → Calendar (`/discover?tab=events&view=calendar`): every public event in a month from `GET /api/v1/events`. Month grid on desktop, list on phones; cancelled events are struck through; Subscribe is the site-wide .ics feed.',
      },
    },
  },
  decorators: [withTahtiRouter('/discover?tab=events&view=calendar')],
  args: {
    initialMonth: new Date(2026, 8, 1),
    events: calendarEvents,
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Month: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByTestId('event-month-grid'),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('link', { name: /Subscribe to the calendar/ }),
    ).toBeVisible();
  },
};

export const ListLayout: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('event-month-grid');
    await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
    await expect(await canvas.findByTestId('event-agenda')).toBeVisible();
  },
};

export const NextMonth: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByTestId('event-month-grid');
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }));
    await expect(
      await canvas.findByTestId('event-month-grid'),
    ).toBeInTheDocument();
  },
};
