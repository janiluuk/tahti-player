import { expect, test, type Page } from '@playwright/test';

import { verifiedEmailLogIn, waitForRegistrationSignIn } from './helpers/auth';
import { waitForE2eHooks } from './helpers/e2eHooks';

const PASSWORD = 'Secure-Passw0rd';

function uniqueEmail(label: string): string {
  return `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function verificationPath(page: Page, email: string): Promise<string> {
  await waitForE2eHooks(page);
  const path = await page.evaluate(
    (address) => window.__tahtiE2e?.verificationUrl(address) ?? null,
    email,
  );
  expect(path).toMatch(/^\/verify\?token=/);
  return path as string;
}

async function joinWithoutVerifying(page: Page, email: string): Promise<void> {
  await page.goto('/join');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
}

/** Leaves the check-your-email wait so a later /verify visit stays manual. */
async function abandonAutoSignIn(page: Page): Promise<void> {
  await page
    .getByRole('dialog', { name: /Check your email/i })
    .getByRole('button', { name: 'Sign in' })
    .click();
  await expect(
    page.getByRole('dialog', { name: /Log in|Sign in/i }),
  ).toBeVisible();
}

async function signInUntilBlocked(page: Page, email: string) {
  await page.getByRole('button', { name: 'Sign in' }).click();
  const dialog = page.getByRole('dialog', { name: /Log in|Sign in/i });
  await dialog.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(
    dialog.getByText(
      `Your email is not verified yet. Open the link we sent to ${email}`,
    ),
  ).toBeVisible();
  return dialog;
}

test('a blocked login offers Resend, and the new link replaces the old one', async ({
  page,
}) => {
  const email = uniqueEmail('resend-login');
  await joinWithoutVerifying(page, email);
  const firstLink = await verificationPath(page, email);

  const dialog = await signInUntilBlocked(page, email);
  await dialog
    .getByRole('button', { name: 'Resend verification email' })
    .click();
  await expect(
    dialog.getByText(
      `If ${email} still needs verifying, a new link is on its way.`,
    ),
  ).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Send again' }),
  ).toBeVisible();

  const secondLink = await verificationPath(page, email);
  expect(secondLink).not.toBe(firstLink);

  await page.goto(firstLink);
  await expect(
    page.getByRole('heading', { name: 'This link has expired' }),
  ).toBeVisible();

  await page.goto(secondLink);
  await expect(
    page.getByRole('heading', { name: 'Email verified' }),
  ).toBeVisible();
});

test('the verify page takes a code typed by hand', async ({ page }) => {
  const email = uniqueEmail('manual-code');
  await joinWithoutVerifying(page, email);
  const token = new URL(
    await verificationPath(page, email),
    'http://localhost',
  ).searchParams.get('token') as string;
  await abandonAutoSignIn(page);
  await page.getByTestId('dialog-x-close').click();

  await page.goto('/verify');
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Enter code manually' }).click();
  const verify = page.getByRole('button', { name: 'Verify email' });
  await expect(verify).toBeDisabled();

  await page.getByLabel('Verification code').fill('mock-expired');
  await verify.click();
  await expect(
    page.getByRole('heading', { name: 'This link has expired' }),
  ).toBeVisible();

  await expect(page.getByLabel('Verification code')).toHaveValue(
    'mock-expired',
  );
  await page.getByLabel('Verification code').fill(token);
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(
    page.getByRole('heading', { name: 'Email verified' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Enter code manually' }),
  ).toHaveCount(0);

  await verifiedEmailLogIn(page).click();
  const logIn = page.getByRole('dialog', { name: /Log in|Sign in/i });
  await logIn.getByLabel('Email').fill(email);
  await logIn.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await logIn.getByRole('button', { name: 'Sign in' }).click();
  await expect(
    page.getByRole('button', { name: /^Signed in as/ }),
  ).toBeVisible();
});

test('an expired link on the verify page leads to a Resend that works', async ({
  page,
}) => {
  const email = uniqueEmail('expired-resend');
  await joinWithoutVerifying(page, email);
  const staleLink = await verificationPath(page, email);

  const dialog = await signInUntilBlocked(page, email);
  await dialog
    .getByRole('button', { name: 'Resend verification email' })
    .click();
  await expect(dialog.getByRole('status')).toContainText(
    'a new link is on its way',
  );
  const freshLink = await verificationPath(page, email);

  await page.goto(staleLink);
  await expect(
    page.getByRole('heading', { name: 'This link has expired' }),
  ).toBeVisible();

  const send = page.getByRole('button', { name: 'Send a new link' });
  await expect(send).toBeDisabled();
  await page.getByLabel('Email address').fill(email);
  await send.click();
  await expect(
    page.getByText(/a new link is on its way/, { exact: false }),
  ).toBeVisible();

  const resentLink = await verificationPath(page, email);
  expect(resentLink).not.toBe(freshLink);

  await page.goto(freshLink);
  await expect(
    page.getByRole('heading', { name: 'This link has expired' }),
  ).toBeVisible();

  await page.goto(resentLink);
  await expect(
    page.getByRole('heading', { name: 'Email verified' }),
  ).toBeVisible();
});

test('confirming the emailed link signs a pending join in', async ({
  page,
}) => {
  const email = uniqueEmail('auto-signin');
  await joinWithoutVerifying(page, email);
  const path = await verificationPath(page, email);
  await page.goto(path);
  await waitForRegistrationSignIn(page);
});
