import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsBoard } from './helpers/auth';

test('Admin → Storage shows usage overview or empty tokens', async ({
  page,
}) => {
  await signInAsBoard(page);
  await acknowledgeGuidelines(page);
  await page.goto('/admin/storage');
  await expect(
    page.getByRole('heading', { name: /Storage/i }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('tab', { name: /Storage|Files/i }).first(),
  ).toBeVisible();
  const backends = page.getByLabel(/Storage servers|storage backends/i);
  await expect(backends.or(page.getByTestId('storage-backend-r2'))).toBeVisible(
    { timeout: 15_000 },
  );
});
