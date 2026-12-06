import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsListener } from './helpers/auth';

test('Settings → Account Become an artist opens channel setup', async ({
  page,
}) => {
  await signInAsListener(page);
  await acknowledgeGuidelines(page);
  await page.goto('/settings/account');
  await page.getByTestId('account-become-artist').click();
  await expect(
    page.getByRole('heading', {
      name: /Create your channel|Design your channel/i,
    }),
  ).toBeVisible();
});
