import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioBookingCalendar } from '@tahti-web/components/RadioBookingCalendar';
import { expect, screen, userEvent, waitFor } from 'storybook/test';

import { MOCK_USERS, withMockAuth, withTahtiRouter } from './_lib/decorators';

const meta: Meta<typeof RadioBookingCalendar> = {
  title: 'Tahti/Studio/RadioBookingCalendar',
  component: RadioBookingCalendar,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  decorators: [withTahtiRouter('/studio/shows')],
  args: {
    isOpen: true,
    onClose: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// Signed in with a channel — booking form + prepared-show picker render
// below the month grid, backed by fetchShowBookings/fetchShowSeries.
export const SignedInArtist: Story = {
  decorators: [withMockAuth(MOCK_USERS.artist)],
};

export const OnlyMyShows: Story = {
  decorators: [withMockAuth(MOCK_USERS.artist)],
  play: async () => {
    const toggle = await screen.findByTestId('radio-calendar-only-mine');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() =>
      expect(screen.getByText('My channel schedule')).toBeVisible(),
    );
  },
};

export const SignedOutHasNoMineFilter: Story = {
  decorators: [withMockAuth(null)],
  play: async () => {
    await screen.findByText('Tahti Radio schedule');
    await expect(screen.queryByTestId('radio-calendar-only-mine')).toBeNull();
  },
};

// No account — booking form is replaced by a sign-in prompt.
export const SignedOut: Story = {
  decorators: [withMockAuth(null)],
};
