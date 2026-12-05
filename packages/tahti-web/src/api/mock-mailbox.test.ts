import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  loginRequest,
  registerRequest,
  verifyEmailRequest,
} from './client-auth';
import { resendVerificationEmail } from './membership';
import { clearMockMailbox, mockVerificationPath } from './mock-mailbox';

const input = {
  email: 'New.Artist@example.com',
  password: 'Password-A1',
  username: 'newartist',
  displayName: 'New Artist',
};

describe('mock verification mail', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    clearMockMailbox();
  });

  afterEach(() => {
    clearMockMailbox();
    vi.unstubAllEnvs();
  });

  it('blocks sign-in until the confirmation link is opened', async () => {
    await expect(registerRequest(input)).resolves.toMatchObject({ ok: true });
    const path = mockVerificationPath(input.email);
    expect(path).toMatch(/^\/verify\?token=mock-verify-/);

    await expect(
      loginRequest(input.email, input.password),
    ).resolves.toMatchObject({ ok: false, code: 'email_not_verified' });

    const token = new URLSearchParams(path?.split('?')[1]).get('token') ?? '';
    await expect(verifyEmailRequest(token)).resolves.toMatchObject({
      ok: true,
    });
    await expect(
      loginRequest(input.email, input.password),
    ).resolves.toMatchObject({ ok: true });
  });

  it('replaces the link when the mail is sent again', async () => {
    await registerRequest(input);
    const first = mockVerificationPath(input.email);
    await resendVerificationEmail(input.email);
    const second = mockVerificationPath(input.email);
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);

    const oldToken =
      new URLSearchParams(first?.split('?')[1]).get('token') ?? '';
    await expect(verifyEmailRequest(oldToken)).resolves.toMatchObject({
      ok: false,
      reason: 'invalid',
    });
    await expect(
      loginRequest(input.email, input.password),
    ).resolves.toMatchObject({ ok: false, code: 'email_not_verified' });
  });

  it('still lets a seeded demo account sign in', async () => {
    await expect(
      loginRequest('artist@tahti.live', 'demo-password'),
    ).resolves.toMatchObject({ ok: true });
  });

  it('keeps the Storybook fixture token working', async () => {
    await expect(
      verifyEmailRequest('mock-verify-token'),
    ).resolves.toMatchObject({ ok: true });
  });
});
