import type { Meta, StoryObj } from '@storybook/react-vite';
import { EventTicketBadge } from '@tahti-web/components/events/EventTicketBadge';
import { expect, within } from 'storybook/test';

const meta: Meta<typeof EventTicketBadge> = {
  title: 'Tahti/Events/EventTicketBadge',
  component: EventTicketBadge,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Ticket state from the ticket seller on imported listings (Biletti.fi): on sale, sold out, or when sales open.',
      },
    },
  },
  args: {
    event: {
      status: 'PUBLISHED',
      ticketStatus: 'ON_SALE',
      ticketSaleStartsAt: null,
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const OnSale: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('Tickets on sale'),
    ).toBeVisible();
  },
};

export const SoldOut: Story = {
  args: {
    event: {
      status: 'PUBLISHED',
      ticketStatus: 'SOLD_OUT',
      ticketSaleStartsAt: null,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Sold out')).toBeVisible();
  },
};

export const NotYetOnSale: Story = {
  args: {
    event: {
      status: 'PUBLISHED',
      ticketStatus: 'NOT_YET',
      ticketSaleStartsAt: '2027-01-10T10:00:00.000Z',
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByTestId('event-ticket-status'),
    ).toHaveTextContent(/^Tickets from /);
  },
};

export const CancelledShowsNothing: Story = {
  args: {
    event: {
      status: 'CANCELLED',
      ticketStatus: 'SOLD_OUT',
      ticketSaleStartsAt: null,
    },
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByTestId('event-ticket-status'),
    ).toBeNull();
  },
};
