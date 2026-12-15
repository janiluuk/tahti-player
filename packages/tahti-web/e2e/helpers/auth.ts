import { expect, type Page } from '@playwright/test';

export const E2E_EMAIL = process.env.TAHTI_E2E_EMAIL ?? 'artist@tahti.live';
export const E2E_PASSWORD = process.env.TAHTI_E2E_PASSWORD ?? 'demo-password';

/** Local mock runs seed the session; TAHTI_E2E_LOGIN_FORM=1 drives the form. */
function isLocalMockBaseUrl(): boolean {
  if (process.env.TAHTI_E2E_LOGIN_FORM === '1') {
    return false;
  }
  const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? '';
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(baseUrl);
}

function buildSeededMockUser(
  email: string,
  board = false,
): Record<string, unknown> {
  const lower = email.trim().toLowerCase();
  const isListener =
    lower === 'listener@tahti.live' ||
    lower.startsWith('listener+') ||
    lower.startsWith('listener.');
  const isSocialOnly = lower.startsWith('oauth.');
  const username =
    email
      .split('@')[0]
      ?.replace(/\+.*$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '') || 'demo';

  return {
    id: `mock-${email}`,
    email,
    username,
    displayName: isListener
      ? 'Demo Listener'
      : username === 'demo'
        ? 'Demo Artist'
        : username,
    role: board ? 'BOARD' : isListener ? 'LISTENER' : 'ARTIST',
    roles: board ? ['BOARD', 'ARTIST'] : isListener ? ['LISTENER'] : ['ARTIST'],
    tier: isListener ? 'FREE' : 'ARTIST',
    avatarUrl: null,
    isMember: !isListener,
    isBoard: board,
    channel: isListener
      ? null
      : {
          slug: username,
          state: 'OFFLINE',
          goneLiveAt: null,
          customDomain: null,
          customDomainVerified: false,
          ingest: 'disconnected',
          reconnectDeadline: null,
        },
    ...(isSocialOnly ? { hasPassword: false } : {}),
  };
}

type MockSessionHooks = {
  setMockSessionUser: (user: Record<string, unknown>) => void;
};

/**
 * Local mock runs skip the login form. The mock API keeps its own in-memory
 * session (the one the app's auth refresh reads), so the seed sets that too,
 * through the hooks the mock bundle exposes, and then the stored copy.
 */
async function seedMockAuth(
  page: Page,
  email: string,
  board = false,
): Promise<void> {
  const user = buildSeededMockUser(email, board);
  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.__tahtiE2e), null, {
    timeout: 15_000,
  });
  await page.evaluate(
    ({ seeded, id }) => {
      const hooks = window.__tahtiE2e as unknown as MockSessionHooks;
      hooks.setMockSessionUser(seeded);
      localStorage.setItem(
        'tahti-web-auth',
        JSON.stringify({ state: { user: seeded }, version: 0 }),
      );
      localStorage.setItem(`tahti-web-onboarded:${id}`, '1');
      localStorage.setItem(
        'tahti-web-mock-notifications-dismissed',
        JSON.stringify(['notification-mock-sticky-policy']),
      );
    },
    { seeded: user, id: String(user.id) },
  );
  await page.reload();
  await expect(
    page.getByRole('button', { name: /^Signed in as/ }),
  ).toBeVisible();
}

/** Sign in through the login form, even on local mock runs. */
export async function signInWithForm(
  page: Page,
  email = E2E_EMAIL,
  password = E2E_PASSWORD,
): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(
    page.getByRole('button', { name: /^Signed in as/ }),
  ).toBeVisible();
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth');
    const userId = raw ? JSON.parse(raw)?.state?.user?.id : null;
    if (typeof userId === 'string') {
      localStorage.setItem(`tahti-web-onboarded:${userId}`, '1');
    }
    localStorage.setItem(
      'tahti-web-mock-notifications-dismissed',
      JSON.stringify(['notification-mock-sticky-policy']),
    );
  });
}

/** Sign in via the auth dialog and mark the account as onboarded. */
export async function signIn(
  page: Page,
  email = E2E_EMAIL,
  password = E2E_PASSWORD,
): Promise<void> {
  if (isLocalMockBaseUrl()) {
    await seedMockAuth(page, email, false);
    return;
  }
  await signInWithForm(page, email, password);
}

export const E2E_LISTENER_EMAIL =
  process.env.TAHTI_E2E_LISTENER_EMAIL ?? 'listener@tahti.live';
export const E2E_LISTENER_PASSWORD =
  process.env.TAHTI_E2E_LISTENER_PASSWORD ?? 'demo-password';

/** Signs in as a listener: an account without a channel. */
export async function signInAsListener(page: Page): Promise<void> {
  await signIn(page, E2E_LISTENER_EMAIL, E2E_LISTENER_PASSWORD);
}

/** Signs in as the artist, then gives the stored user the board role. */
export async function signInAsBoard(page: Page): Promise<void> {
  if (isLocalMockBaseUrl()) {
    await seedMockAuth(page, E2E_EMAIL, true);
    return;
  }
  await signIn(page);
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth') as string;
    const auth = JSON.parse(raw);
    auth.state.user.role = 'BOARD';
    auth.state.user.roles = ['BOARD', 'ARTIST'];
    auth.state.user.isBoard = true;
    localStorage.setItem('tahti-web-auth', JSON.stringify(auth));
  });
  await page.reload();
}

/** Confirms the mock verification mail without leaving the Join dialog, so
 * the dialog can poll and sign the user in. */
export async function openRegistrationEmail(
  page: Page,
  email: string,
): Promise<void> {
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  const confirmed = await page.evaluate(
    (address) => window.__tahtiE2e?.confirmEmail?.(address) ?? null,
    email,
  );
  expect(confirmed).toBe('ok');
}

/** Waits until Join's verification poll signs the new account in. */
export async function waitForRegistrationSignIn(page: Page): Promise<void> {
  await expect(page.getByRole('button', { name: /^Signed in as/ })).toBeVisible(
    { timeout: 15_000 },
  );
}

/** The verify page's Log in button. The top bar has another control with
 * the same name. */
export function verifiedEmailLogIn(page: Page) {
  return page
    .getByTestId('player-workspace-main')
    .getByRole('button', { name: 'Log in' });
}

/** Dismisses the community guidelines toast when it covers the page. */
export async function acknowledgeGuidelines(page: Page): Promise<void> {
  await page.evaluate(() => {
    try {
      // Merge rather than overwrite: a spec that marked notifications read
      // keeps them read when it navigates through this helper.
      const key = 'tahti-web-mock-notifications-dismissed';
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      const ids = new Set(Array.isArray(stored) ? stored : []);
      ids.add('notification-mock-sticky-policy');
      localStorage.setItem(key, JSON.stringify([...ids]));
    } catch {
      return;
    }
  });
  const acknowledge = page
    .getByTestId('guidelines-banner')
    .getByRole('button', { name: 'Acknowledge' });
  if (await acknowledge.isVisible().catch(() => false)) {
    await acknowledge.click();
  }
}
