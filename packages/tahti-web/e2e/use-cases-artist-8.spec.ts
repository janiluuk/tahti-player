import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

async function sectionOrder(page: Page): Promise<string[]> {
  return page
    .getByTestId('listen-dashboard')
    .getByRole('heading', { level: 2 })
    .allTextContents();
}

test('artist: moves a Listen section up with the keyboard and the order sticks', async ({
  page,
}) => {
  await open(page, '/');
  const dashboard = page.getByTestId('listen-dashboard');
  await expect(
    dashboard.getByRole('heading', { name: 'New releases' }),
  ).toBeVisible();
  const before = await sectionOrder(page);
  const from = before.indexOf('New releases');
  expect(from).toBeGreaterThan(0);
  const above = before[from - 1];

  await page.getByTestId('listen-order-toggle').click();
  const handle = dashboard.getByRole('button', {
    name: 'Move New releases',
    exact: true,
  });
  await expect(handle).toHaveAttribute('aria-roledescription', 'sortable');
  await handle.focus();
  // dnd-kit announces each keyboard step in a live region; waiting on it keeps
  // the next key from landing before the sensor has measured the blocks.
  const announcement = page.getByRole('status').filter({
    hasText: /draggable item new-releases/i,
  });
  await page.keyboard.press('Space');
  await expect(announcement).toContainText('over droppable area new-releases');
  await page.keyboard.press('ArrowUp');
  await expect(announcement).not.toContainText(
    'over droppable area new-releases',
  );
  await page.keyboard.press('Space');
  await expect
    .poll(async () => (await sectionOrder(page)).indexOf('New releases'))
    .toBe(from - 1);
  await page.getByTestId('listen-order-toggle').click();

  await page.reload();
  await expect(
    dashboard.getByRole('heading', { name: 'New releases' }),
  ).toBeVisible();
  const after = await sectionOrder(page);
  expect(after.indexOf('New releases')).toBe(from - 1);
  expect(after.indexOf(above)).toBe(from);
});

test('artist: books a Tahti Radio slot from Radio → Shows and finds the show listed', async ({
  page,
}) => {
  await open(page, '/radio?tab=shows');
  const shows = page.getByTestId('radio-booked-shows');
  await shows.getByRole('button', { name: 'Book a slot' }).first().click();

  const calendar = page.getByRole('dialog', { name: 'Tahti Radio schedule' });
  // Radio → Shows lists the next 14 days only.
  const day = new Date(Date.now() + 2 * 86_400_000);
  if (day.getMonth() !== new Date().getMonth()) {
    await calendar.getByRole('button', { name: 'Next month' }).click();
  }
  const dayButtons = calendar.getByRole('button', {
    name: String(day.getDate()),
    exact: true,
  });
  await (day.getDate() > 20 ? dayButtons.last() : dayButtons.first()).click();
  await calendar.getByRole('button', { name: 'Book a slot' }).last().click();

  const form = page.getByRole('dialog', { name: 'Book a Tahti Radio slot' });
  const showName = `Polar Static Hour ${Date.now()}`;
  await form.getByRole('textbox', { name: 'Show name' }).fill(showName);
  await form.getByRole('radio', { name: 'Talk' }).check();
  await form.getByRole('button', { name: 'Book 1h slot' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: `${showName} — Episode 1` }),
  ).toBeVisible();

  await page.goBack();
  const booked = shows.getByRole('listitem').filter({ hasText: showName });
  await expect(booked).toContainText('(you)');
  await booked.getByRole('link', { name: showName }).click();
  await expect(page).toHaveURL(/\/radio\/show\/[^/?]+$/);
});
