import { expect, test } from '@playwright/test';

import { signIn } from './helpers/auth';

test('artist: imports yani-ho SoundCloud after setting that profile name', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/studio/sounds');
  await page.getByRole('button', { name: 'Import' }).click();
  const wizard = page.getByTestId('import-wizard');
  await expect(wizard).toBeVisible();
  await page.getByTestId('import-wizard-source-soundcloud').click();
  const profile = page.getByLabel(/SoundCloud profile/i);
  if (await profile.isVisible()) {
    await profile.fill('yani-ho');
    await page.getByRole('button', { name: 'Save and continue' }).click();
  }
  const track = page.getByRole('checkbox', {
    name: /yani-ho — Northern Lights/,
  });
  await expect(track).toBeVisible();
  await track.click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('This is what will be imported')).toBeVisible();
  await page.getByRole('button', { name: 'Import selected' }).click();
  await expect(
    page.getByRole('progressbar', { name: 'Importing' }),
  ).toHaveAttribute('aria-valuenow', '1');
});
