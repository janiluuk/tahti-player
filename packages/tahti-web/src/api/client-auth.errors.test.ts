import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loginRequest, registerRequest } from './client-auth';
import { resendVerificationEmail } from './membership';

function respondWith(body: unknown, status: number) {
  const fetchMock = vi.fn(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const registerInput = {
  email: 'nova@example.com',
  password: 'Password-A1',
  username: 'nova',
  displayName: 'Nova',
};

describe('auth request errors', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '0');
    vi.stubEnv('VITE_ALLOW_MOCK_FALLBACK', '0');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('marks the 403 "verify your email" login answer', async () => {
    respondWith({ error: 'Please verify your email before logging in' }, 403);
    await expect(loginRequest('a@example.com', 'pw')).resolves.toMatchObject({
      ok: false,
      code: 'email_not_verified',
    });
  });

  it('does not mark other 403 login answers as unverified', async () => {
    respondWith({ error: 'This account is suspended' }, 403);
    const result = await loginRequest('a@example.com', 'pw');
    expect(result).toMatchObject({ ok: false });
    expect(result).not.toHaveProperty('code');
  });

  it('maps validation issues to register fields', async () => {
    respondWith(
      {
        error: 'Validation error',
        issues: [
          { path: ['username'], message: 'Username too long' },
          { path: ['displayName'], message: 'Display name too long' },
          { path: [], message: 'Something else' },
        ],
      },
      400,
    );
    await expect(registerRequest(registerInput)).resolves.toMatchObject({
      ok: false,
      fieldErrors: {
        username: 'Username too long',
        displayName: 'Display name too long',
      },
      formError: 'Something else',
    });
  });

  it('maps a 409 taken email to the email field', async () => {
    respondWith({ error: 'email is already taken' }, 409);
    await expect(registerRequest(registerInput)).resolves.toMatchObject({
      ok: false,
      fieldErrors: { email: 'email is already taken' },
      formError: null,
    });
  });

  it('keeps errors without a field as the form error', async () => {
    respondWith({ error: 'hCaptcha verification failed' }, 400);
    const result = await registerRequest(registerInput);
    expect(result).toEqual({
      ok: false,
      error: 'hCaptcha verification failed',
    });
  });

  it('sends the hCaptcha token with register and resend', async () => {
    const fetchMock = respondWith({ message: 'ok' }, 201);
    await registerRequest({ ...registerInput, hcaptchaToken: 'tok-1' });
    await resendVerificationEmail('nova@example.com', 'tok-2');
    const bodies = (
      fetchMock.mock.calls as unknown as Array<[string, RequestInit]>
    ).map(([, init]) => JSON.parse(String(init.body)));
    expect(bodies[0]).toMatchObject({ hcaptchaToken: 'tok-1' });
    expect(bodies[1]).toEqual({
      email: 'nova@example.com',
      hcaptchaToken: 'tok-2',
    });
  });
});

describe('mock login', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('answers "+unverified" addresses like an unverified account', async () => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    await expect(
      loginRequest('nova+unverified@example.com', 'pw'),
    ).resolves.toMatchObject({ ok: false, code: 'email_not_verified' });
  });
});
