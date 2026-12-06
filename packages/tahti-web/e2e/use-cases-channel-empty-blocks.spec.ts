import { expect, test } from '@playwright/test';

test.describe('Channel empty blocks', () => {
  test('hides upcoming shows when the schedule is empty', async ({ page }) => {
    await page.goto('/channel/demo');
    await expect(
      page.getByText('No upcoming shows booked.', { exact: true }),
    ).toHaveCount(0);
  });
});
