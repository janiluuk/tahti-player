import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';

test('Studio Releases remembers search in the URL', async ({ page }) => {
  await signIn(page);
  await acknowledgeGuidelines(page);
  await page.goto('/studio/releases');
  const filters = page.getByTestId('release-filters');
  await expect(filters).toBeVisible({ timeout: 15_000 });
  const search = filters.getByRole('searchbox');
  await search.fill('Aurora');
  await expect(page).toHaveURL(/q=Aurora/, { timeout: 5_000 });
  await page.reload();
  await expect(filters.getByRole('searchbox')).toHaveValue('Aurora');
  await expect(page).toHaveURL(/q=Aurora/);
});
