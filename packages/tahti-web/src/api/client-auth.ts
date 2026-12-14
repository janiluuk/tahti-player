import { i18n } from '@tahti-player/i18n';

import { dropCookieSession, preferTokenAuth } from '../lib/authTokenPreference';
import { currentLocale } from '../lib/locale';
import { choiceToUiLocale, useLanguageStore } from '../stores/languageStore';
import {
  getAuthSession,
  usesNativeAuthStorage,
  whenAuthSessionRestored,
} from './auth-session-client';
import { requestJson } from './client-request';
import { apiBase } from './http';
import {
  confirmMockVerification,
  issueMockVerification,
  mockAccountNeedsVerification,
} from './mock-mailbox';
import { mockFixture, type PasswordLinkInfo } from './mock-overrides';
import {
  buildMockLoginUser,
  clearMockSessionUser,
  getMockSessionUser,
  setMockSessionUser,
} from './mock-session';
import { apiErrorMeta, isForceMock, type FetchMeta } from './mode';
import { RequestJsonError } from './request-json';
import type { AuthUser } from './types';

type LoginTokenFields = {
  accessToken?: string;
  expiresIn?: number;
  refreshToken?: string;
};

/** Only the desktop app, which keeps the token in the OS keychain, asks for
 * the refresh token in the response body; browsers get it as an HttpOnly cookie. */
function refreshTokenDelivery(): { refreshTokenDelivery?: 'body' } {
  return usesNativeAuthStorage() ? { refreshTokenDelivery: 'body' } : {};
}

async function captureLoginTokens(
  data: LoginTokenFields,
  userId?: string,
): Promise<void> {
  if (!data.accessToken || !data.expiresIn) {
    return;
  }
  await getAuthSession().setFromLogin({
    accessToken: data.accessToken,
    expiresIn: data.expiresIn,
    refreshToken: data.refreshToken,
    userId,
  });
}

export async function fetchAuthMe(): Promise<{
  data: AuthUser | null;
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: getMockSessionUser(),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  // Signed-out visitors always get 401 here. Handle it as a normal null
  // session without throwing, so the browser console stays quiet.
  try {
    await whenAuthSessionRestored();
    const accessToken = getAuthSession().getAccessToken();
    const dropCookie = dropCookieSession();
    if (dropCookie && !accessToken) {
      return { data: null, meta: { source: 'api' } };
    }
    const meUrl = `${apiBase()}/api/auth/me`;
    const requestMe = (credentials: RequestCredentials, bearer: boolean) =>
      fetch(meUrl, {
        credentials,
        headers: {
          Accept: 'application/json',
          ...(bearer && accessToken
            ? { Authorization: `Bearer ${accessToken}` }
            : {}),
        },
      });
    const bearerOnly = Boolean(accessToken) && preferTokenAuth();
    let res = await requestMe(bearerOnly ? 'omit' : 'include', true);
    if (bearerOnly && res.status === 401 && !dropCookie) {
      res = await requestMe('include', false);
    }
    if (res.status === 401) {
      return { data: null, meta: { source: 'api' } };
    }
    if (!res.ok) {
      return {
        data: null,
        meta: {
          source: 'api',
          reason: `/api/auth/me → ${res.status}`,
        },
      };
    }
    const data = (await res.json()) as AuthUser;
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: null, meta: apiErrorMeta(err) };
  }
}

export type LoginErrorCode = 'email_not_verified';

/** The API answers 403 both for an unverified email and for a blocked
 * account; only the message tells them apart. */
const EMAIL_NOT_VERIFIED_MESSAGE = /verify your email/i;

export const MOCK_UNVERIFIED_LOGIN_ERROR =
  'Please verify your email before logging in';

export async function loginRequest(
  email: string,
  password: string,
): Promise<
  | { ok: true; user: AuthUser; requiresTotp?: false }
  | { ok: true; requiresTotp: true; challengeId: string }
  | { ok: false; error: string; code?: LoginErrorCode; mock?: boolean }
> {
  if (isForceMock()) {
    if (email.includes('+unverified') || mockAccountNeedsVerification(email)) {
      return {
        ok: false,
        error: MOCK_UNVERIFIED_LOGIN_ERROR,
        code: 'email_not_verified',
        mock: true,
      };
    }
    // Demo 2FA: email contains "+totp" or password is "totp-demo"
    if (email.includes('+totp') || password === 'totp-demo') {
      return {
        ok: true,
        requiresTotp: true,
        challengeId: 'mock-totp-challenge',
      };
    }
    const user = buildMockLoginUser(email);
    setMockSessionUser(user);
    return { ok: true, user };
  }
  try {
    const { data } = await requestJson<
      {
        user?: AuthUser;
        requiresTotp?: boolean;
        challengeId?: string;
      } & LoginTokenFields
    >('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        deviceLabel:
          typeof navigator !== 'undefined'
            ? navigator.userAgent.slice(0, 120)
            : undefined,
        ...refreshTokenDelivery(),
      }),
    });
    if (data.requiresTotp && data.challengeId) {
      return { ok: true, requiresTotp: true, challengeId: data.challengeId };
    }
    if (!data.user) {
      return { ok: false, error: i18n.t('web:apiErrors.loginFailed') };
    }
    await captureLoginTokens(data, data.user.id);
    return { ok: true, user: data.user };
  } catch (err) {
    const unverified =
      err instanceof RequestJsonError &&
      err.status === 403 &&
      EMAIL_NOT_VERIFIED_MESSAGE.test(err.message);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.loginFailed'),
      ...(unverified ? { code: 'email_not_verified' as const } : {}),
    };
  }
}

export async function loginTotpRequest(
  challengeId: string,
  code: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  if (isForceMock()) {
    if (
      challengeId === 'mock-totp-challenge' &&
      (code === '000000' || code === '123456')
    ) {
      const user = buildMockLoginUser('demo+totp@tahti.live', {
        username: 'demo-totp',
        id: 'mock-totp-user',
        displayName: 'Demo TOTP',
        channel: {
          slug: 'demo-totp',
          state: 'OFFLINE',
          goneLiveAt: null,
          customDomain: null,
          customDomainVerified: false,
        },
      });
      setMockSessionUser(user);
      return { ok: true, user };
    }
    return { ok: false, error: i18n.t('web:apiErrors.invalidCode') };
  }
  try {
    const { data } = await requestJson<{ user: AuthUser } & LoginTokenFields>(
      '/api/auth/login/totp',
      {
        method: 'POST',
        body: JSON.stringify({
          challengeId,
          code,
          deviceLabel:
            typeof navigator !== 'undefined'
              ? navigator.userAgent.slice(0, 120)
              : undefined,
          ...refreshTokenDelivery(),
        }),
      },
    );
    if (!data.user) {
      return { ok: false, error: i18n.t('web:apiErrors.loginFailed') };
    }
    await captureLoginTokens(data, data.user.id);
    return { ok: true, user: data.user };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.invalidCode'),
    };
  }
}

export type RegisterField = 'email' | 'username' | 'displayName' | 'password';

export type RegisterFieldErrors = Partial<Record<RegisterField, string>>;

const REGISTER_FIELDS: readonly RegisterField[] = [
  'email',
  'username',
  'displayName',
  'password',
];

const CONFLICT_MESSAGE = /^(email|username) is (already taken|reserved)$/;

/** Splits a register error into per-field messages (validation `issues[]`
 * and the 409 "… is already taken" / "username is reserved" answers) and
 * whatever is left for the form-level error. */
export function registerErrorFields(err: RequestJsonError): {
  fieldErrors: RegisterFieldErrors;
  rest: string | null;
} {
  const fieldErrors: RegisterFieldErrors = {};
  const body = (err.body ?? {}) as {
    error?: string;
    issues?: Array<{ path?: Array<string | number>; message?: string }>;
  };
  if (err.status === 409 && typeof body.error === 'string') {
    const match = CONFLICT_MESSAGE.exec(body.error);
    if (match) {
      fieldErrors[match[1] as RegisterField] = body.error;
      return { fieldErrors, rest: null };
    }
    return { fieldErrors, rest: err.message };
  }
  if (!Array.isArray(body.issues) || body.issues.length === 0) {
    return { fieldErrors, rest: err.message };
  }
  const unmapped: string[] = [];
  for (const issue of body.issues) {
    const message = issue.message?.trim();
    if (!message) {
      continue;
    }
    const field = issue.path?.find(
      (part): part is RegisterField =>
        typeof part === 'string' &&
        (REGISTER_FIELDS as readonly string[]).includes(part),
    );
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = message;
    } else if (!field) {
      unmapped.push(message);
    }
  }
  return {
    fieldErrors,
    rest: unmapped.length ? unmapped.join(' · ') : null,
  };
}

let lastMockRegisterInput: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  hcaptchaToken?: string;
} | null = null;

export function getLastMockRegisterInput() {
  return lastMockRegisterInput;
}

/** The language a new account starts in: the visitor's pick, or Finnish
 * when the app is showing Finnish on its own; otherwise it keeps following
 * the browser. */
function signUpUiLocale(): 'en' | 'fi' | null {
  const { choice } = useLanguageStore.getState();
  if (choice !== 'auto') {
    return choiceToUiLocale(choice);
  }
  return currentLocale() === 'fi_FI' ? 'fi' : null;
}

export async function registerRequest(input: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  hcaptchaToken?: string;
}): Promise<
  | { ok: true; message: string }
  | {
      ok: false;
      error: string;
      /** Present when at least one message belongs to a field; `formError`
       * then holds only what no field took. */
      fieldErrors?: RegisterFieldErrors;
      formError?: string | null;
    }
> {
  if (isForceMock()) {
    lastMockRegisterInput = input;
    issueMockVerification(input.email);
    return {
      ok: true,
      message: i18n.t('web:auth.registrationSuccessDescription', {
        email: input.email,
      }),
    };
  }
  try {
    const { data } = await requestJson<{ message: string }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ ...input, uiLocale: signUpUiLocale() }),
      },
    );
    return { ok: true, message: data.message };
  } catch (err) {
    if (err instanceof RequestJsonError) {
      const { fieldErrors, rest } = registerErrorFields(err);
      if (Object.keys(fieldErrors).length) {
        return { ok: false, error: err.message, fieldErrors, formError: rest };
      }
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:apiErrors.registrationFailed'),
    };
  }
}

export type VerifyEmailFailure = 'alreadyVerified' | 'invalid' | 'failed';

const ALREADY_VERIFIED_ERRORS = new Set([
  'Token already used',
  'Email already verified',
]);
const INVALID_TOKEN_ERRORS = new Set([
  'Token expired',
  'Invalid verification token',
  'Missing or invalid token',
]);

/** Maps the API's `/api/auth/verify` error text to what the user can do
 * next: log in, ask for a new link, or retry. */
export function classifyVerifyError(error: string): VerifyEmailFailure {
  if (ALREADY_VERIFIED_ERRORS.has(error)) {
    return 'alreadyVerified';
  }
  if (INVALID_TOKEN_ERRORS.has(error)) {
    return 'invalid';
  }
  return 'failed';
}

const MOCK_VERIFY_ERRORS: Record<string, string> = {
  'mock-used': 'Token already used',
  'mock-expired': 'Token expired',
};

export async function verifyEmailRequest(
  token: string,
): Promise<
  | { ok: true; message: string }
  | { ok: false; error: string; reason: VerifyEmailFailure }
> {
  if (isForceMock()) {
    const mockError = MOCK_VERIFY_ERRORS[token];
    if (mockError) {
      return {
        ok: false,
        error: mockError,
        reason: classifyVerifyError(mockError),
      };
    }
    const confirmed = confirmMockVerification(token);
    if (confirmed === 'used') {
      return {
        ok: false,
        error: 'Token already used',
        reason: 'alreadyVerified',
      };
    }
    if (confirmed === 'missing') {
      return {
        ok: false,
        error: 'Token expired',
        reason: 'invalid',
      };
    }
    return { ok: true, message: 'Mock verify OK' };
  }
  try {
    const { data } = await requestJson<{ message: string }>(
      `/api/auth/verify?token=${encodeURIComponent(token)}`,
    );
    return { ok: true, message: data.message };
  } catch (err) {
    const error =
      err instanceof Error
        ? err.message
        : i18n.t('web:apiErrors.verificationFailed');
    return { ok: false, error, reason: classifyVerifyError(error) };
  }
}

/** GET /api/auth/setup-password?token= — one-time invite link that lets a
 * passwordless account (board-invited, imported) set an initial password. */
export async function fetchSetupPasswordInfo(
  token: string,
): Promise<PasswordLinkInfo> {
  if (isForceMock()) {
    return mockFixture(
      'setupPasswordInfo',
      {
        ok: true,
        email: 'newartist@tahti.live',
        username: 'newartist',
        displayName: 'New Artist',
      },
      token,
    );
  }
  try {
    const { data } = await requestJson<{
      email: string;
      username: string;
      displayName: string;
    }>(`/api/auth/setup-password?token=${encodeURIComponent(token)}`);
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.invalidOrExpiredLink'),
    };
  }
}

export async function submitSetupPassword(
  token: string,
  password: string,
  email?: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  if (isForceMock()) {
    const user = buildMockLoginUser(email || 'newartist@tahti.live');
    setMockSessionUser(user);
    return { ok: true, user };
  }
  try {
    await requestJson<{ ok: true; user: Partial<AuthUser> }>(
      '/api/auth/setup-password',
      { method: 'POST', body: JSON.stringify({ token, password }) },
    );
    // POST sets the session cookie but returns a partial user shape —
    // fetch the full session user the same way login/register do.
    const me = await fetchAuthMe();
    if (!me.data) {
      return {
        ok: false,
        error: i18n.t('web:accountStringsBatch39.passwordSetNoSession'),
      };
    }
    return { ok: true, user: me.data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotSetPassword'),
    };
  }
}

/** POST /api/auth/forgot-password — always returns a generic message, even
 * for unknown emails, so the endpoint can't be used to enumerate accounts. */
export async function submitForgotPassword(email: string): Promise<string> {
  const fallback = i18n.t('web:accountStringsBatch39.forgotPasswordSent');
  if (isForceMock()) {
    return fallback;
  }
  try {
    const { data } = await requestJson<{ message?: string }>(
      '/api/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) },
    );
    return data.message ?? fallback;
  } catch {
    return fallback;
  }
}

/** GET /api/auth/reset-password?token= — resolves the account behind a
 * password-reset link before the user commits to a new password. */
export async function fetchResetPasswordInfo(
  token: string,
): Promise<PasswordLinkInfo> {
  if (isForceMock()) {
    return mockFixture(
      'resetPasswordInfo',
      {
        ok: true,
        email: 'newartist@tahti.live',
        username: 'newartist',
        displayName: 'New Artist',
      },
      token,
    );
  }
  try {
    const { data } = await requestJson<{
      email: string;
      username: string;
      displayName: string;
    }>(`/api/auth/reset-password?token=${encodeURIComponent(token)}`);
    return { ok: true, ...data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.invalidOrExpiredLink'),
    };
  }
}

export async function submitResetPassword(
  token: string,
  password: string,
  email?: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  if (isForceMock()) {
    const user = buildMockLoginUser(email || 'newartist@tahti.live');
    setMockSessionUser(user);
    return { ok: true, user };
  }
  try {
    await requestJson<{ ok: true; user: Partial<AuthUser> }>(
      '/api/auth/reset-password',
      { method: 'POST', body: JSON.stringify({ token, password }) },
    );
    const me = await fetchAuthMe();
    if (!me.data) {
      return {
        ok: false,
        error: i18n.t('web:accountStringsBatch39.passwordResetNoSession'),
      };
    }
    return { ok: true, user: me.data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('web:batch53.couldNotResetPassword'),
    };
  }
}

export async function logoutRequest(): Promise<void> {
  if (isForceMock()) {
    clearMockSessionUser();
    return;
  }
  try {
    await getAuthSession().signOut();
  } catch {
    // ignore
  }
}
