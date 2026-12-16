import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

import { E2E_EMAIL, E2E_PASSWORD } from './helpers/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function signIn(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(E2E_EMAIL);
  await page.getByLabel('Password').fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth');
    const userId = raw ? JSON.parse(raw)?.state?.user?.id : null;
    if (typeof userId === 'string') {
      localStorage.setItem(`tahti-web-onboarded:${userId}`, '1');
    }
  });
}

test('Reference mastering: reached from the audio editor, masters to a reference on the server, and compares before saving', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/studio/archive/arch-mock-1/editor');

  await page.getByRole('link', { name: 'Mastering' }).click();
  await expect(page).toHaveURL(/\/studio\/mastering\/arch-mock-1/);

  await expect(
    page.getByRole('heading', { name: 'Reference mastering' }),
  ).toBeVisible();

  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles(
      path.join(__dirname, 'fixtures', 'mastering-reference-loud.wav'),
    );
  await page.getByRole('button', { name: 'Match to reference' }).click();

  await expect(page.getByTestId('ab-compare')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('tab', { name: 'Compare' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByTestId('ab-compare-wave-b')).toBeVisible();
  await page.getByTestId('ab-compare-b').click();
  await expect(page.getByTestId('ab-compare-b')).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(page.getByRole('link', { name: 'Download WAV' })).toBeVisible();
  await page.getByRole('button', { name: 'Save as a new version' }).click();
  await expect(page.getByText('Saved as a new version.')).toBeVisible();
});

test('Reference mastering is also reachable from the track editor dialog', async ({
  page,
}) => {
  // The dialog's tab bar sits below the fold at the default test viewport.
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.goto('/studio/sounds');

  await page
    .getByRole('button', { name: /^Edit / })
    .first()
    .click();
  const editor = page.getByRole('dialog', { name: 'Edit track' });
  await editor.getByRole('tab', { name: 'Advanced' }).click();
  await editor
    .getByRole('link', { name: 'Match to a reference track' })
    .click();
  await expect(page).toHaveURL(/\/studio\/mastering\//);
});
