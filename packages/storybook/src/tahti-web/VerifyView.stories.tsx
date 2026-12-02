import type { Meta, StoryObj } from '@storybook/react-vite';
import { VerifyView } from '@tahti-web/views/VerifyView';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  withMockAuth,
  withPageSurface,
  withTahtiRouter,
} from './_lib/decorators';
import { withLocationSearch } from './_lib/location';

const meta: Meta<typeof VerifyView> = {
  title: 'Tahti/Auth/VerifyView',
  component: VerifyView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '`/verify?token=`: verifies the signup email straight from the link; expired links offer a new one, used links say the address is already verified.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    withTahtiRouter('/verify'),
    withMockAuth(null),
    withPageSurface(),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Opened from the email link: verifies on load, then offers Log in. */
export const FromEmailLink: Story = {
  beforeEach: withLocationSearch('?token=mock-verify-token'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'Email verified' }),
      ).toBeVisible(),
    );
    await expect(canvas.getByRole('button', { name: 'Log in' })).toBeVisible();
    await expect(canvas.queryByRole('textbox')).toBeNull();
  },
};

/** Second visit to a used link: already verified, Log in. */
export const AlreadyVerified: Story = {
  beforeEach: withLocationSearch('?token=mock-used'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'Email already verified' }),
      ).toBeVisible(),
    );
    await expect(canvas.getByRole('button', { name: 'Log in' })).toBeVisible();
  },
};

/** Expired link: ask for a new one. */
export const ExpiredLink: Story = {
  beforeEach: withLocationSearch('?token=mock-expired'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'This link has expired' }),
      ).toBeVisible(),
    );
    await userEvent.type(
      canvas.getByLabelText('Email address'),
      'artist@example.com',
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Send a new link' }),
    );
    await waitFor(() =>
      expect(canvas.getByText(/a new link is on its way/)).toBeVisible(),
    );
  },
};

/** No token in the URL: resend form, with the code field behind a fallback. */
export const EnterCodeManually: Story = {
  beforeEach: withLocationSearch(''),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Enter code manually' }),
    );
    await userEvent.type(
      canvas.getByLabelText('Verification code'),
      'pasted-token',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Verify email' }));
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'Email verified' }),
      ).toBeVisible(),
    );
  },
};
