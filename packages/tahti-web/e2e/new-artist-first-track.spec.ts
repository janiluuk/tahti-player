import { expect, test, type Page } from '@playwright/test';

import {
  acknowledgeGuidelines,
  openRegistrationEmail,
  waitForRegistrationSignIn,
} from './helpers/auth';

function tinyWav(): Buffer {
  const dataBytes = 800;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(8000, 24);
  header.writeUInt32LE(16000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataBytes, 40);
  return Buffer.concat([header, Buffer.alloc(dataBytes)]);
}

async function markOnboarded(page: Page): Promise<void> {
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth');
    const userId = raw ? JSON.parse(raw)?.state?.user?.id : null;
    if (typeof userId === 'string') {
      localStorage.setItem(`tahti-web-onboarded:${userId}`, '1');
    }
  });
}

test('a new artist verifies email, then publishes a track', async ({
  page,
}) => {
  const email = `new-artist-${Date.now()}@example.com`;
  const password = 'Secure-Passw0rd';

  await page.goto('/join?as=artist');
  // Captcha stays off in the mock app (invite-readiness); Join must not block on a widget.
  await expect(page.getByTestId('hcaptcha-widget-stub')).toHaveCount(0);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open the confirmation link' }),
  ).toHaveAttribute('href', /\/verify\?token=/);

  await openRegistrationEmail(page, email);
  await waitForRegistrationSignIn(page);
  await markOnboarded(page);
  await acknowledgeGuidelines(page);

  await page.goto('/studio/upload');
  await page.locator('input[type=file]').first().setInputFiles({
    name: 'first-night.wav',
    mimeType: 'audio/wav',
    buffer: tinyWav(),
  });
  await expect(page.getByText('first-night.wav')).toBeVisible();
  await page.getByRole('button', { name: 'Upload file' }).click();
  await expect(page).toHaveURL(/\/studio\/sounds\//);
  await expect(
    page.getByRole('heading', { level: 1, name: 'First night' }),
  ).toBeVisible();
  await expect(page.getByText('Your track is public')).toBeVisible();
});
