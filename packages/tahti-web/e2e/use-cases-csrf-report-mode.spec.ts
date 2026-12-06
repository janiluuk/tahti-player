import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsListener } from './helpers/auth';

test.describe('CSRF report mode', () => {
  test('signed-in studio still loads on the mock app', async ({ page }) => {
    await signInAsListener(page);
    await acknowledgeGuidelines(page);
    await page.goto('/studio');
    await expect(
      page.getByTestId('studio-nav').or(page.locator('main')),
    ).toBeVisible({
      timeout: 15_000,
    });
  });
});
