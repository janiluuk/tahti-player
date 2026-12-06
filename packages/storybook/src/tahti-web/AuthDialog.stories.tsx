import type { Decorator, Meta, StoryObj } from '@storybook/react-vite';
import {
  clearMockMailbox,
  issueMockVerification,
} from '@tahti-web/api/mock-mailbox';
import { AuthDialog } from '@tahti-web/components/AuthDialog';
import { useAuthModalStore } from '@tahti-web/stores/authModalStore';
import { useAuthStore } from '@tahti-web/stores/authStore';
import { expect, userEvent, waitFor } from 'storybook/test';

import { i18n } from '@tahti-player/i18n';

import { withTahtiRouter } from './_lib/decorators';
import { findDialog } from './_lib/play';

function withLocale(locale: 'en_US' | 'fi_FI'): Decorator {
  return (Story) => {
    void i18n.changeLanguage(locale);
    return <Story />;
  };
}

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

/** Join is Listener/Artist tabs + email/passwords; field errors sit on the field. */
export const Join: Story = {
  decorators: [withLocale('en_US'), withAuthModal('join')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await expect(
      dialog.getByText('Create an account with your email, then confirm it.'),
    ).toBeVisible();
    await expect(
      dialog.getByRole('tablist', { name: 'Account type' }),
    ).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Listener' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const create = dialog.getByRole('button', { name: 'Create account' });
    await expect(create).toBeEnabled();
    await expect(dialog.queryByLabelText('Artist name')).toBeNull();
    await expect(
      dialog.queryByRole('heading', { name: 'Password' }),
    ).toBeNull();

    await userEvent.click(create);
    await expect(dialog.getByText('Enter your email.')).toBeVisible();
    await expect(dialog.getByText('Enter a password.')).toBeVisible();

    await userEvent.type(dialog.getByLabelText('Email'), 'band@example.com');
    await userEvent.type(dialog.getByLabelText('Password'), 'Secret-pass1');
    await userEvent.type(dialog.getByLabelText('Confirm password'), 'other');
    await expect(dialog.getByText('Passwords do not match.')).toBeVisible();

    await userEvent.clear(dialog.getByLabelText('Confirm password'));
    await userEvent.type(
      dialog.getByLabelText('Confirm password'),
      'Secret-pass1',
    );
    await waitFor(() =>
      expect(dialog.queryByText('Passwords do not match.')).toBeNull(),
    );
  },
};

/** Artist tab stays short — channel and name wait for Studio. */
export const JoinAsArtist: Story = {
  decorators: [
    withLocale('en_US'),
    (Story) => {
      useAuthStore.setState({
        user: null,
        hydrated: true,
        loading: false,
        error: null,
        errorCode: null,
        fieldErrors: null,
        totpChallengeId: null,
      });
      useAuthModalStore.setState({
        isOpen: true,
        mode: 'join',
        oauthError: null,
        joinKind: 'SINGLE',
      });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await expect(dialog.getByRole('tab', { name: 'Artist' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(
      dialog.getByText(/set your artist name, handle and channel in Studio/i),
    ).toBeVisible();
    await expect(dialog.queryByLabelText('Artist name')).toBeNull();
    await expect(dialog.queryByLabelText('Handle')).toBeNull();
  },
};

/** API field errors land on the matching control in red, not a footer dump. */
export const JoinFieldErrors: Story = {
  decorators: [
    withLocale('en_US'),
    (Story) => {
      useAuthStore.setState({
        user: null,
        hydrated: true,
        loading: false,
        error: null,
        errorCode: null,
        fieldErrors: {
          email: 'email is already taken',
        },
        totpChallengeId: null,
      });
      useAuthModalStore.setState({
        isOpen: true,
        mode: 'join',
        oauthError: null,
        joinKind: null,
      });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await expect(
      await dialog.findByText(/An account with this email already exists/),
    ).toBeVisible();
    await expect(
      dialog.queryByText(/Before you can create the account/),
    ).toBeNull();
  },
};

/** Finnish Join copy matches the Listener/Artist tab flow. */
export const JoinFinnish: Story = {
  decorators: [withLocale('fi_FI'), withAuthModal('join')],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Liity/);
    await expect(
      dialog.getByText('Luo tili sähköpostilla ja vahvista se.'),
    ).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Kuuntelija' })).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Artisti' })).toBeVisible();
    const create = dialog.getByRole('button', { name: 'Luo tili' });
    await expect(create).toBeEnabled();
    await expect(dialog.queryByLabelText('Artistinimi')).toBeNull();

    await userEvent.type(
      dialog.getByLabelText('Sähköposti'),
      'band@example.com',
    );
    await userEvent.type(dialog.getByLabelText('Salasana'), 'Secret-pass1');
    await userEvent.type(dialog.getByLabelText('Vahvista salasana'), 'other');
    await expect(dialog.getByText('Salasanat eivät täsmää.')).toBeVisible();

    await userEvent.clear(dialog.getByLabelText('Vahvista salasana'));
    await userEvent.type(
      dialog.getByLabelText('Vahvista salasana'),
      'Secret-pass1',
    );
    await waitFor(() =>
      expect(dialog.queryByText('Salasanat eivät täsmää.')).toBeNull(),
    );
    await i18n.changeLanguage('en_US');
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

/** Successful join replaces the form with a check-your-email modal that waits. */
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
        tryLoginAfterVerification: async () => ({ status: 'waiting' }),
      });
      useAuthModalStore.setState({ isOpen: true, mode: 'join' });
      return <Story />;
    },
  ],
  play: async ({ canvasElement }) => {
    const dialog = await findDialog(canvasElement, /Join/);
    await userEvent.type(dialog.getByLabelText('Email'), 'join@example.com');
    await userEvent.type(
      dialog.getByLabelText('Password', { exact: true }),
      'Secret-pass1',
    );
    await userEvent.type(
      dialog.getByLabelText('Confirm password'),
      'Secret-pass1',
    );
    await userEvent.click(
      dialog.getByRole('button', { name: 'Create account' }),
    );
    await findDialog(canvasElement, /Check your email/);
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
