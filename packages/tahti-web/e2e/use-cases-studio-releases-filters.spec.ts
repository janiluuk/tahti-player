import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsArtist } from './helpers/auth';

test.describe('Studio Releases filters', () => {
  test('shows the bordered release filter bar', async ({ page }) => {
    await signInAsArtist(page);
    await acknowledgeGuidelines(page);
    await page.goto('/studio/releases');
    await expect(page.getByTestId('release-filters')).toBeVisible({
      timeout: 15_000,
    });
  });
});
