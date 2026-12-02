import { expect, test } from '@playwright/test';

import { signIn } from './helpers/auth';
import { expectNoPhoneOverflow } from './helpers/phoneOverflow';

const NARROW_DESKTOP = { width: 1024, height: 768 } as const;

const ROUTES = ['/', '/listen', '/studio', '/studio/upload'] as const;

test('desktop 1024: Listen and Studio home stay inside the window', async ({
  page,
}) => {
  await page.setViewportSize(NARROW_DESKTOP);
  await signIn(page);
  for (const path of ROUTES) {
    await page.goto(path);
    await expect(page.locator('main h1:visible').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expectNoPhoneOverflow(page, path);
  }
});
