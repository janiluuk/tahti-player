import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines, signInAsBoard } from './helpers/auth';

test('help feedback form lands in the admin support inbox', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const subject = `Governing interest ${Date.now()}`;

  await signInAsBoard(page);
  await page.goto('/help');
  await acknowledgeGuidelines(page);
  await page.getByTestId('help-hub-feedback').click();
  await expect(page).toHaveURL(/\/help\/support$/);
  const form = page.getByTestId('help-feedback-form');
  await expect(form).toBeVisible();
  await form.getByLabel('Subject').fill(subject);
  await form
    .getByLabel('Message')
    .fill('I want to know more about governing membership.');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('We received your message.')).toBeVisible();

  await page.goto('/admin/moderation/support');
  await acknowledgeGuidelines(page);
  await expect(page.getByRole('main').getByText(subject).first()).toBeVisible();
});
