import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signInAsBoard } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAsBoard(page);
});

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

test('admin: Vendors marks a connected integration live and keeps a stub blocking launch', async ({
  page,
}) => {
  await open(page, '/admin/vendors');
  const panel = (name: string | RegExp) =>
    page
      .getByRole('main')
      .locator('section')
      .filter({ has: page.getByRole('heading', { level: 2, name }) });

  const status = panel('Distribution status').getByRole('listitem');
  await expect(status.filter({ hasText: 'Mixcloud' })).toContainText('Live');
  await expect(status.filter({ hasText: 'Revelator' })).toContainText(
    'Blocking launch',
  );

  const integrations = panel('Integrations').getByRole('listitem');
  const mixcloud = integrations.filter({ hasText: 'Mixcloud' });
  await expect(mixcloud).toContainText('Live');
  await expect(mixcloud).toContainText('Sound uploads connected');
  await expect(mixcloud).not.toContainText('Verify before live');
  await expect(integrations.filter({ hasText: 'Revelator' })).toContainText(
    'Blocking launch',
  );

  const summary = panel(/launch blockers? · /);
  const heading = await summary
    .getByRole('heading', { level: 2 })
    .textContent();
  const blockers = Number(/^(\d+) launch/.exec(heading ?? '')?.[1]);
  expect(blockers).toBeGreaterThan(0);
  const blockerRows = summary.getByRole('listitem');
  await expect(blockerRows).toHaveCount(blockers);
  await expect(blockerRows.filter({ hasText: /^Revelator:/ })).toHaveCount(1);
  await expect(blockerRows.filter({ hasText: /^Mixcloud:/ })).toHaveCount(0);
});

test('admin: Map approves a case and keeps a review comment until the log is cleared', async ({
  page,
}) => {
  await open(page, '/admin/map');
  const firstCase = page.locator('#case-anon-home');
  const title = 'Home / listen directory';

  await firstCase.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(firstCase.getByText('approved', { exact: true })).toBeVisible();

  const note = `Spacing under the header ${Date.now()}`;
  const notesName = { name: `Your notes for ${title}` };
  const form = firstCase
    .locator('form')
    .filter({ has: page.getByRole('textbox', notesName) });
  await form.getByRole('textbox', notesName).fill(note);
  await form.getByRole('button', { name: 'Save comment' }).click();
  await expect(form.getByText('Saved on this device.')).toBeVisible();

  const saved = page.locator('#saved-comments');
  await expect(saved.getByText(note)).toBeVisible();
  await expect(saved).toContainText('1 total · 1 open');

  await page.reload();
  await expect(
    firstCase.getByRole('button', { name: 'Unapprove' }),
  ).toBeVisible();
  await expect(saved.getByText(note)).toBeVisible();

  await saved.getByRole('button', { name: 'Resolve' }).click();
  await expect(saved).toContainText('1 total · 0 open');

  await firstCase.getByRole('button', { name: 'Unapprove' }).click();
  await expect(firstCase.getByText('approved', { exact: true })).toHaveCount(0);

  await saved.getByRole('button', { name: 'Clear log' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Clear log' })
    .click();
  await expect(saved).toHaveCount(0);
});
