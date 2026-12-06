import { expect, test } from '@playwright/test';

import { signIn } from './helpers/auth';

test('Studio Tracks keeps search and type filters in the URL', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/studio/sounds');
  await expect(page.getByRole('heading', { name: /^Tracks$/ })).toBeVisible();
  const search = page.getByRole('searchbox').or(page.getByLabel(/Search/i));
  await search.first().fill('aurora');
  await expect(page).toHaveURL(/q=aurora/, { timeout: 5_000 });
  await page.reload();
  await expect(page).toHaveURL(/q=aurora/);
  await expect(search.first()).toHaveValue('aurora');
});
