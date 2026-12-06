import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

async function openUpload(page: Page) {
  await page.goto('/studio/upload');
  await acknowledgeGuidelines(page);
}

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

async function chooseFile(page: Page, name: string) {
  await page.locator('input[type=file]').first().setInputFiles({
    name,
    mimeType: 'audio/wav',
    buffer: tinyWav(),
  });
  await expect(page.getByRole('main').getByText(name)).toBeVisible();
}

test('artist: sees upload progress and can cancel before it finishes', async ({
  page,
}) => {
  await openUpload(page);
  await page.evaluate(() => {
    window.__TAHTI_MOCK_UPLOAD_MS = 2_000;
  });
  await chooseFile(page, 'e2e-cancel.wav');

  const upload = page
    .getByRole('main')
    .getByRole('button', { name: 'Upload file' });
  await upload.click();

  const progress = page.getByTestId('sound-upload-progress');
  await expect(progress).toBeVisible();
  await expect(progress.getByRole('progressbar')).toBeVisible();
  await expect(
    progress.getByRole('button', { name: 'Cancel upload' }),
  ).toBeVisible();

  await progress.getByRole('button', { name: 'Cancel upload' }).click();
  await expect(progress).toHaveCount(0);
  await expect(page).toHaveURL(/\/studio\/upload/);
  await expect(page.getByTestId('uploaded-next-steps')).toHaveCount(0);
});

test('artist: after a successful upload sees the public next-steps card', async ({
  page,
}) => {
  await openUpload(page);
  await chooseFile(page, 'e2e-public.wav');
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Upload file' })
    .click();
  await expect(page).toHaveURL(/\/studio\/sounds\/.+[?&]uploaded=true/);
  await expect(page.getByTestId('uploaded-next-steps')).toBeVisible();
  await expect(page.getByText('Your track is public')).toBeVisible();
});

test('artist: a private upload shows the private next-steps card', async ({
  page,
}) => {
  await openUpload(page);
  await chooseFile(page, 'e2e-private.wav');
  await page.getByRole('radio', { name: 'Private' }).click();
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Upload file' })
    .click();
  await expect(page).toHaveURL(/\/studio\/sounds\/.+[?&]uploaded=true/);
  await expect(page.getByTestId('uploaded-next-steps')).toBeVisible();
  await expect(page.getByText('Your track is private')).toBeVisible();
});
