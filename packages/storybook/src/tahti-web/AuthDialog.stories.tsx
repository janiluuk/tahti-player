import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import {
  clearMockMailbox,
  issueMockVerification,
} from '@tahti-web/api/mock-mailbox';
import { AuthDialog } from '@tahti-web/components/AuthDialog';
import { useAuthModalStore } from '@tahti-web/stores/authModalStore';
import { useAuthStore } from '@tahti-web/stores/authStore';
import { expect, userEvent, waitFor } from 'storybook/test';

import { withTahtiRouter } from './_lib/decorators';
import { findDialog } from './_lib/play';

/** Seeds the auth modal store to a given open/mode state before render —
 * mirrors withMockAuth's pattern, but for the modal-visibility store this
 * component reads instead of the auth store. */
function withAuthModal(
  mode: 'login' | 'join' = 'login',
  totpChallengeId: string | null = null,
): Decorator {
  return (Story) => {
    useAuthStore.setState({
      user: null,
      hydrated: true,
      loading: false,
      error: null,
      errorCode: null,
      fieldErrors: null,
      totpChallengeId,
    });
    useAuthModalStore.setState({ isOpen: true, mode, oauthError: null });
    return <Story />;
  };
}

const meta: Meta<typeof AuthDialog> = {
  title: 'Tahti/Auth/AuthDialog',
  component: AuthDialog,
  parameters: { layout: 'centered' },
  decorators: [withTahtiRouter('/')],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Sign in waits for both fields; "Join" switches to the join form. */
export const Login: Story = {
  decorators: [withAuthModal('login')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Log in/);
    await expect(
      dialog.getByText('Sign in to unlock your library, studio, and chat.'),
    ).toBeVisible();
    await expect(
      dialog.getByRole('link', { name: 'Forgot password?' }),
    ).toHaveAttribute('href', '/forgot-password');
    const signIn = dialog.getByRole('button', { name: 'Sign in' });
    await expect(signIn).toBeDisabled();
    await userEvent.type(dialog.getByLabelText('Email'), 'liina@example.com');
    await expect(signIn).toBeDisabled();
    await userEvent.type(dialog.getByLabelText('Password'), 'secret-pass');
    await expect(signIn).toBeEnabled();

    await userEvent.click(dialog.getByRole('button', { name: 'Join' }));
    const join = await findDialog(canvasElement, /Join/);
    await expect(
      join.getByRole('button', { name: 'Create account' }),
    ).toBeVisible();
  },
};

/** Configured providers show above the email form with an "or" divider. */
export const ContinueWithProviders: Story = {
  decorators: [withAuthModal('login')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Log in/);
    await expect(
      await dialog.findByRole('button', { name: 'Continue with Google' }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Continue with Facebook' }),
    ).toBeVisible();
    await expect(dialog.getByRole('separator', { name: 'or' })).toBeVisible();
  },
};

/** A Google/Facebook return with `oauth_error=email_in_use` explains what to do. */
export const OAuthEmailInUse: Story = {
  decorators: [
    (Story) => {
      useAuthStore.setState({
        user: null,
        hydrated: true,
        loading: false,
        error: null,
        totpChallengeId: null,
      });
      useAuthModalStore.getState().openWithOAuthError('email_in_use');
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Log in/);
    await expect(
      dialog.getByText(/An account with this email already exists/),
    ).toBeVisible();
  },
};

/** Join checks the passwords and the account type changes the name label. */
export const Join: Story = {
  decorators: [withAuthModal('join')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await expect(
      dialog.getByText('Create an account, then verify your email.'),
    ).toBeVisible();
    await expect(
      dialog.getByRole('heading', { name: 'Your account' }),
    ).toBeVisible();
    await expect(
      dialog.getByRole('heading', { name: 'Password' }),
    ).toBeVisible();
    const create = dialog.getByRole('button', { name: 'Create account' });
    await expect(create).toBeDisabled();

    await expect(dialog.getByLabelText('Artist name')).toBeVisible();
    await userEvent.click(
      dialog.getByRole('radio', { name: 'Band / Collective' }),
    );
    await expect(dialog.getByLabelText('Collective name')).toBeVisible();

    await userEvent.type(dialog.getByLabelText('Email'), 'band@example.com');
    await userEvent.type(
      dialog.getByLabelText('Collective name'),
      'Aurora Unit',
    );
    await userEvent.type(dialog.getByLabelText('Password'), 'Secret-pass1');
    await userEvent.type(dialog.getByLabelText('Confirm password'), 'other');
    await expect(dialog.getByText('Passwords do not match.')).toBeVisible();
    await expect(create).toBeDisabled();

    await userEvent.clear(dialog.getByLabelText('Confirm password'));
    await userEvent.type(
      dialog.getByLabelText('Confirm password'),
      'Secret-pass1',
    );
    await waitFor(() => expect(create).toBeEnabled());
  },
};

/** A wrong code shows the error and keeps the dialog open. */
export const TwoFactorChallenge: Story = {
  decorators: [withAuthModal('login', 'challenge-mock-1')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Two-factor code/);
    const verify = dialog.getByRole('button', { name: 'Verify' });
    await expect(verify).toBeDisabled();
    await userEvent.type(
      dialog.getByLabelText('Authentication or backup code'),
      'ABCD-9999',
    );
    await expect(verify).toBeEnabled();
    await userEvent.click(verify);
    await waitFor(() =>
      expect(dialog.getByText('Invalid code.')).toBeVisible(),
    );
    await expect(dialog.getByRole('button', { name: 'Back' })).toBeVisible();
  },
};

/** Successful join replaces the form with a check-your-email modal. */
export const RegistrationSuccess: Story = {
  decorators: [
    (Story) => {
      clearMockMailbox();
      useAuthStore.setState({
        user: null,
        hydrated: true,
        loading: false,
        error: null,
        totpChallengeId: null,
        register: async ({ email }) => {
          issueMockVerification(email);
          return 'Registration successful';
        },
      });
      useAuthModalStore.setState({ isOpen: true, mode: 'join' });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await userEvent.type(dialog.getByLabelText('Email'), 'join@example.com');
    await userEvent.type(dialog.getByLabelText('Artist name'), 'Joiner');
    await userEvent.type(dialog.getByLabelText('Password'), 'Secret-pass1');
    await userEvent.type(
      dialog.getByLabelText('Confirm password'),
      'Secret-pass1',
    );
    await userEvent.click(
      dialog.getByRole('button', { name: 'Create account' }),
    );
    const success = await findDialog(canvasElement, /Check your email/);
    await expect(
      success.getByText(/We sent a verification link to join@example.com/),
    ).toBeVisible();
    await expect(
      success.getByText(/keeps the confirmation link here/),
    ).toBeVisible();
    await expect(
      success.getByRole('link', { name: 'Open the confirmation link' }),
    ).toBeVisible();
    await userEvent.click(
      success.getByRole('button', { name: 'Resend verification email' }),
    );
    await expect(
      await success.findByText(
        'If join@example.com still needs verifying, a new link is on its way.',
      ),
    ).toBeVisible();
    await expect(
      success.getByText('Close', { selector: 'button' }),
    ).toBeVisible();
  },
};

/** Login with an unverified email explains it and offers a new link; Forgot
 * password stays one click away. Mock: any address with "+unverified". */
export const LoginEmailNotVerified: Story = {
  decorators: [withAuthModal('login')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Log in/);
    await userEvent.type(
      dialog.getByLabelText('Email'),
      'liina+unverified@example.com',
    );
    await userEvent.type(dialog.getByLabelText('Password'), 'secret-pass');
    await userEvent.click(dialog.getByRole('button', { name: 'Sign in' }));
    await expect(
      await dialog.findByText(/Your email is not verified yet/),
    ).toBeVisible();
    await expect(
      dialog.getByRole('link', { name: 'Forgot password?' }),
    ).toBeVisible();
    await userEvent.click(
      dialog.getByRole('button', { name: 'Resend verification email' }),
    );
    await expect(
      await dialog.findByRole('button', { name: 'Send again' }),
    ).toBeVisible();
  },
};

/** Finnish names keep their letters in the handle; an emoji-only name says
 * why Create account is disabled; the handle can be edited directly. */
export const JoinHandleFromName: Story = {
  decorators: [withAuthModal('join')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await userEvent.type(dialog.getByLabelText('Email'), 'aani@example.com');
    await userEvent.type(dialog.getByLabelText('Artist name'), 'Äänitys');
    await expect(dialog.getByLabelText('Handle')).toHaveValue('aanitys');

    await userEvent.clear(dialog.getByLabelText('Artist name'));
    await userEvent.type(dialog.getByLabelText('Artist name'), '🎵');
    await expect(dialog.getByLabelText('Handle')).toHaveValue('');
    await expect(
      dialog.getByText(/Before you can create the account/),
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Create account' }),
    ).toBeDisabled();

    await userEvent.type(dialog.getByLabelText('Handle'), 'Ääni Walli');
    await expect(dialog.getByLabelText('Handle')).toHaveValue('aani-walli');
  },
};
