import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, verifiedEmailLogIn } from './helpers/auth';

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

  await page.goto('/join');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Artist name').fill('First Night');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  const confirmation = page.getByRole('link', {
    name: 'Open the confirmation link',
  });
  await expect(confirmation).toHaveAttribute('href', /\/verify\?token=/);

  await page.getByRole('button', { name: 'Sign in' }).click();
  const blocked = page.getByRole('dialog', { name: /Log in|Sign in/i });
  await blocked.getByLabel('Password', { exact: true }).fill(password);
  await blocked.getByRole('button', { name: 'Sign in' }).click();
  await expect(blocked.getByText(/not verified yet/)).toBeVisible();

  const path = await page.evaluate((address) => {
    return (
      window as {
        __tahtiE2e?: { verificationUrl?: (email: string) => string | null };
      }
    ).__tahtiE2e?.verificationUrl?.(address);
  }, email);
  expect(path).toMatch(/^\/verify\?token=/);
  await page.goto(path!);
  await expect(
    page.getByRole('heading', { name: 'Email verified' }),
  ).toBeVisible();

  await verifiedEmailLogIn(page).click();
  const logIn = page.getByRole('dialog', { name: /Log in|Sign in/i });
  await logIn.getByLabel('Email').fill(email);
  await logIn.getByLabel('Password', { exact: true }).fill(password);
  await logIn.getByRole('button', { name: 'Sign in' }).click();
  await expect(
    page.getByRole('button', { name: /^Signed in as/ }),
  ).toBeVisible();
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
