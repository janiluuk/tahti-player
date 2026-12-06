import { expect, test } from '@playwright/test';

import {
  openRegistrationEmail,
  waitForRegistrationSignIn,
} from './helpers/auth';

const PASSWORD = 'Secure-Passw0rd';

test('Join verify poll signs the new account in', async ({ page }) => {
  const email = `join-auto-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto('/join');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await openRegistrationEmail(page, email);
  await waitForRegistrationSignIn(page);
  await expect(
    page.getByRole('button', { name: /^Signed in as/ }),
  ).toBeVisible();
});
