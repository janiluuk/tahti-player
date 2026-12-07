import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectFocusReturns } from '@tahti-player/ui/test';

import { resendVerificationEmail } from '../api/membership';
import { fetchOAuthProviders, type OAuthProvider } from '../api/oauth';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { AuthDialog } from './AuthDialog';
import { resetOAuthProvidersForTests } from './OAuthSignInButtons';

vi.mock('../api/oauth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/oauth')>()),
  fetchOAuthProviders: vi.fn(),
}));

vi.mock('../api/membership', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/membership')>()),
  resendVerificationEmail: vi.fn(),
}));

vi.mock('../api/username-available', () => ({
  fetchUsernameAvailability: vi.fn(async () => ({ available: true })),
}));

function fillJoin({
  email = 'new@example.com',
  password = 'Password-A1',
}: { email?: string; password?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: password },
  });
}

function providersAre(providers: OAuthProvider[]) {
  vi.mocked(fetchOAuthProviders).mockResolvedValue({
    data: providers,
    meta: { source: 'api' },
  });
}

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
    to: string;
    onClick?: () => void;
  }) => (
    <a href={props.to} onClick={props.onClick}>
      {children}
    </a>
  ),
}));

describe('AuthDialog', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    delete window.hcaptcha;
  });

  beforeEach(() => {
    resetOAuthProvidersForTests();
    providersAre([]);
    useAuthModalStore.setState({
      isOpen: true,
      mode: 'login',
      oauthError: null,
      joinKind: null,
    });
    useAuthStore.setState({
      loading: false,
      error: 'Invalid credentials',
      errorCode: null,
      fieldErrors: null,
      totpChallengeId: null,
      user: null,
      clearError: vi.fn(),
      login: vi.fn(),
      register: vi.fn(),
      tryLoginAfterVerification: vi.fn(async () => ({ status: 'waiting' })),
      completeTotp: vi.fn(),
      cancelTotp: vi.fn(),
    });
  });

  it('exposes login errors with aria-live', () => {
    render(<AuthDialog />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
    expect(alert).toHaveTextContent('Invalid credentials');
  });

  it('returns focus to the opener on close', async () => {
    const user = userEvent.setup();
    useAuthModalStore.setState({ isOpen: false, mode: 'login' });
    useAuthStore.setState({ error: null });
    render(
      <>
        <button
          type="button"
          onClick={() => useAuthModalStore.getState().open('login')}
        >
          Open auth
        </button>
        <AuthDialog />
      </>,
    );
    const opener = screen.getByRole('button', { name: 'Open auth' });
    await user.click(opener);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await expectFocusReturns(opener, async () => {
      await user.keyboard('{Escape}');
    });
  });

  it('exposes password mismatch on join with aria-live', () => {
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Password-A1' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'Password-B1' },
    });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'polite');
    expect(alert).toHaveTextContent('Passwords do not match.');
  });

  it('accepts a backup code for a two-factor login challenge', () => {
    const completeTotp = vi.fn(async () => undefined);
    useAuthStore.setState({
      error: null,
      totpChallengeId: 'challenge-1',
      completeTotp,
    });
    render(<AuthDialog />);

    expect(
      screen.getByText(/authenticator app or a backup code/),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText('Authentication or backup code'), {
      target: { value: 'ABCD-1111' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));

    expect(completeTotp).toHaveBeenCalledWith('ABCD-1111');
  });

  it('names the password rule a new password breaks', () => {
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password-a' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Add an uppercase letter.',
    );
  });

  it('opens a check-your-email modal after registration succeeds', async () => {
    const register = vi.fn(async () => 'ok');
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null, register });
    render(<AuthDialog />);

    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { name: /Check your email/i }),
    ).toBeVisible();
    expect(register).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'Password-A1',
      username: 'new',
      displayName: 'New',
    });
    expect(
      screen.getByText(/We sent a verification link to new@example.com/),
    ).toBeVisible();
    expect(
      screen.getByText(/Waiting for you to confirm your email/),
    ).toBeVisible();
    expect(screen.getByText('Close', { selector: 'button' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Resend verification email' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Create account' })).toBeNull();
  });

  it('signs the user in once email verification succeeds', async () => {
    const register = vi.fn(async () => 'ok');
    const tryLoginAfterVerification = vi
      .fn()
      .mockResolvedValueOnce({ status: 'waiting' })
      .mockResolvedValueOnce({ status: 'signed_in' });
    useAuthModalStore.setState({ mode: 'join', isOpen: true });
    useAuthStore.setState({
      error: null,
      register,
      tryLoginAfterVerification,
    });
    vi.useFakeTimers();
    render(<AuthDialog />);
    fillJoin();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByRole('heading', { name: /Check your email/i }),
    ).toBeVisible();
    expect(tryLoginAfterVerification).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(tryLoginAfterVerification).toHaveBeenCalledTimes(2);
    expect(useAuthModalStore.getState().isOpen).toBe(false);
  });

  it('resends the verification mail from the confirmation', async () => {
    vi.mocked(resendVerificationEmail).mockResolvedValue({
      ok: true,
      message: 'sent',
    });
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null, register: vi.fn(async () => 'ok') });
    render(<AuthDialog />);
    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: /Check your email/i });
    fireEvent.click(
      screen.getByRole('button', { name: 'Resend verification email' }),
    );
    expect(resendVerificationEmail).toHaveBeenCalledWith(
      'new@example.com',
      undefined,
    );
    expect(
      await screen.findByText(
        'If new@example.com still needs verifying, a new link is on its way.',
      ),
    ).toBeVisible();
  });

  it('links Terms and Privacy under the Join form', async () => {
    useAuthModalStore.setState({ mode: 'join' });
    render(<AuthDialog />);
    expect(
      screen.getByRole('link', { name: 'Terms of service' }),
    ).toHaveAttribute('href', '/terms');
    expect(
      screen.getByRole('link', { name: 'Privacy policy' }),
    ).toHaveAttribute('href', '/privacy');
  });

  it('clears the pending auto-login when the user chooses Sign in', async () => {
    const { clearPendingSignupLogin, readPendingSignupLogin } =
      await import('../lib/pendingSignupLogin');
    clearPendingSignupLogin();
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null, register: vi.fn(async () => 'ok') });
    render(<AuthDialog />);
    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: /Check your email/i });
    expect(readPendingSignupLogin()?.email).toBe('new@example.com');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(readPendingSignupLogin()).toBeNull();
    expect(
      screen.getByRole('dialog', { name: /Log in|Sign in/i }),
    ).toBeVisible();
  });

  it('offers resend and password reset when login needs a verified email', async () => {
    vi.mocked(resendVerificationEmail).mockResolvedValue({
      ok: true,
      message: 'sent',
    });
    useAuthStore.setState({
      error: 'Please verify your email before logging in',
      errorCode: 'email_not_verified',
    });
    render(<AuthDialog />);
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'late@example.com' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your email is not verified yet. Open the link we sent to late@example.com, or send a new one.',
    );
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Resend verification email' }),
    );
    expect(resendVerificationEmail).toHaveBeenCalledWith(
      'late@example.com',
      undefined,
    );
    expect(
      await screen.findByRole('button', { name: 'Send again' }),
    ).toBeVisible();
  });

  it('keeps join to email and passwords with Listener/Artist tabs', () => {
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);

    expect(screen.getByLabelText('Email')).toBeVisible();
    expect(screen.getByLabelText('Password')).toBeVisible();
    expect(screen.getByLabelText('Confirm password')).toBeVisible();
    expect(screen.getByRole('tablist', { name: 'Account type' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Listener' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Artist' })).toBeVisible();
    expect(screen.queryByLabelText('Artist name')).toBeNull();
    expect(screen.queryByLabelText('Display name')).toBeNull();
    expect(screen.queryByLabelText('Handle')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Password' })).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Appearance' })).toBeNull();
  });

  it('shows client validation errors next to the join fields on submit', () => {
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByLabelText('Email')).toHaveAccessibleErrorMessage(
      'Enter your email.',
    );
    expect(
      screen.getByLabelText('Password', { exact: true }),
    ).toHaveAccessibleErrorMessage('Enter a password.');
    expect(
      screen.getByLabelText('Confirm password'),
    ).toHaveAccessibleErrorMessage('Confirm your password.');
    expect(screen.queryByText(/Before you can create the account/)).toBeNull();
  });

  it('shows API field errors on the matching join fields', () => {
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);
    act(() => {
      useAuthStore.setState({
        fieldErrors: {
          email: 'email is already taken',
        },
      });
    });
    expect(screen.getByLabelText('Email')).toHaveAccessibleErrorMessage(
      'An account with this email already exists. Log in instead, or use Forgot password.',
    );
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'other@example.com' },
    });
    expect(screen.getByLabelText('Email')).not.toHaveAccessibleErrorMessage();
  });

  it('sends the hCaptcha token when a site key is configured', async () => {
    vi.stubEnv('VITE_HCAPTCHA_SITEKEY', 'site-key');
    window.hcaptcha = {
      render: vi.fn(() => 'widget-1'),
      getResponse: vi.fn(() => 'captcha-token'),
      reset: vi.fn(),
    };
    const register = vi.fn(async () => 'ok');
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null, register });
    render(<AuthDialog />);
    expect(window.hcaptcha.render).toHaveBeenCalled();
    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: /Check your email/i });
    await waitFor(() => {
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ hcaptchaToken: 'captcha-token' }),
      );
    });
  });

  it('asks for the captcha before registering without a token', () => {
    vi.stubEnv('VITE_HCAPTCHA_SITEKEY', 'site-key');
    window.hcaptcha = {
      render: vi.fn(() => 'widget-1'),
      getResponse: vi.fn(() => ''),
      reset: vi.fn(),
    };
    const register = vi.fn(async () => 'ok');
    useAuthModalStore.setState({ mode: 'join' });
    useAuthStore.setState({ error: null, register });
    render(<AuthDialog />);
    fillJoin();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(register).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Complete the captcha check first.',
    );
  });

  it.each([
    [['google', 'facebook'] as OAuthProvider[], 'login' as const],
    [['facebook'] as OAuthProvider[], 'join' as const],
  ])('offers the providers the API lists (%j, %s)', async (providers, mode) => {
    providersAre(providers);
    useAuthModalStore.setState({ mode });
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);

    expect(
      await screen.findByRole('button', { name: 'Continue with Facebook' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Continue with Google' }) !== null,
    ).toBe(providers.includes('google'));
    expect(screen.getByRole('separator', { name: 'or' })).toBeVisible();
  });

  it('shows no provider buttons or divider when none are configured', async () => {
    useAuthStore.setState({ error: null });
    render(<AuthDialog />);
    await screen.findByRole('button', { name: 'Sign in' });
    await Promise.resolve();
    expect(screen.queryByRole('button', { name: /Continue with/ })).toBeNull();
    expect(screen.queryByRole('separator', { name: 'or' })).toBeNull();
  });

  it('starts the provider sign-in with the current page as returnTo', async () => {
    providersAre(['google']);
    useAuthStore.setState({ error: null });
    const assign = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      pathname: '/release/nova',
      search: '?t=30',
      assign,
    });
    render(<AuthDialog />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Continue with Google' }),
    );
    expect(assign).toHaveBeenCalledWith(
      expect.stringContaining(
        '/api/auth/oauth/google/start?returnTo=%2Frelease%2Fnova%3Ft%3D30',
      ),
    );
  });

  it('explains an email_in_use return inline', () => {
    useAuthStore.setState({ error: null });
    useAuthModalStore.getState().openWithOAuthError('email_in_use');
    render(<AuthDialog />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'An account with this email already exists. Sign in with your password, then link Google/Facebook in Settings → Security.',
    );
  });
});
