import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyEmailRequest } from '../api/client-auth';
import { resendVerificationEmail } from '../api/membership';
import { useAuthModalStore } from '../stores/authModalStore';
import { VerifyView } from './VerifyView';

vi.mock('../api/client-auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client-auth')>()),
  verifyEmailRequest: vi.fn(),
}));

vi.mock('../api/membership', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/membership')>()),
  resendVerificationEmail: vi.fn(),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

function openWithSearch(search: string) {
  window.history.replaceState(null, '', `/verify${search}`);
}

describe('VerifyView', () => {
  beforeEach(() => {
    useAuthModalStore.setState({ isOpen: false, mode: 'login' });
  });

  afterEach(() => {
    vi.mocked(verifyEmailRequest).mockReset();
    vi.mocked(resendVerificationEmail).mockReset();
    window.history.replaceState(null, '', '/');
  });

  it('verifies the token from the link and offers Log in, with no token field', async () => {
    vi.mocked(verifyEmailRequest).mockResolvedValue({
      ok: true,
      message: 'Email verified',
    });
    openWithSearch('?token=abc');
    render(<VerifyView />);

    expect(
      await screen.findByRole('heading', { name: 'Email verified' }),
    ).toBeVisible();
    expect(verifyEmailRequest).toHaveBeenCalledWith('abc');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(/api\/auth/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(useAuthModalStore.getState()).toMatchObject({
      isOpen: true,
      mode: 'login',
    });
  });

  it('says a used link means the email is already verified', async () => {
    vi.mocked(verifyEmailRequest).mockResolvedValue({
      ok: false,
      error: 'Token already used',
      reason: 'alreadyVerified',
    });
    openWithSearch('?token=used');
    render(<VerifyView />);

    expect(
      await screen.findByRole('heading', { name: 'Email already verified' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('offers a new link for an expired token', async () => {
    vi.mocked(verifyEmailRequest).mockResolvedValue({
      ok: false,
      error: 'Token expired',
      reason: 'invalid',
    });
    vi.mocked(resendVerificationEmail).mockResolvedValue({
      ok: true,
      message: 'sent',
    });
    openWithSearch('?token=old');
    render(<VerifyView />);

    expect(
      await screen.findByRole('heading', { name: 'This link has expired' }),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'new@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send a new link' }));

    await waitFor(() =>
      expect(vi.mocked(resendVerificationEmail).mock.calls[0]?.[0]).toBe(
        'new@example.com',
      ),
    );
    expect(await screen.findByText(/a new link is on its way/)).toBeVisible();
  });

  it('keeps the code field behind "Enter code manually" without a token', async () => {
    vi.mocked(verifyEmailRequest).mockResolvedValue({
      ok: true,
      message: 'ok',
    });
    openWithSearch('');
    render(<VerifyView />);

    expect(
      screen.getByRole('heading', { name: 'Check your email' }),
    ).toBeVisible();
    expect(screen.queryByLabelText('Verification code')).toBeNull();
    expect(verifyEmailRequest).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole('button', { name: 'Enter code manually' }),
    );
    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: 'pasted' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

    expect(
      await screen.findByRole('heading', { name: 'Email verified' }),
    ).toBeVisible();
    expect(verifyEmailRequest).toHaveBeenCalledWith('pasted');
  });
});

describe('classifyVerifyError', () => {
  it('maps API errors to the next step', async () => {
    const { classifyVerifyError } =
      await vi.importActual<typeof import('../api/client-auth')>(
        '../api/client-auth',
      );
    expect(classifyVerifyError('Token already used')).toBe('alreadyVerified');
    expect(classifyVerifyError('Email already verified')).toBe(
      'alreadyVerified',
    );
    expect(classifyVerifyError('Token expired')).toBe('invalid');
    expect(classifyVerifyError('Invalid verification token')).toBe('invalid');
    expect(classifyVerifyError('Failed to fetch')).toBe('failed');
  });
});
