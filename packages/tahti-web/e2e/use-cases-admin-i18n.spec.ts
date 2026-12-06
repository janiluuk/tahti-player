import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsBoard } from './helpers/auth';

test('Admin → Languages says translation routes are not available yet', async ({
  page,
}) => {
  await signInAsBoard(page);
  await acknowledgeGuidelines(page);
  await page.goto('/admin/i18n');
  await expect(page.getByRole('heading', { name: /Languages/i })).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: /not available/i }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /^Add$/ })).toHaveCount(0);
});
