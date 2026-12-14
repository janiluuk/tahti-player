import { expect, test } from '@playwright/test';

import { settle } from './helpers/axe';

const VIEWPORT = { width: 1400, height: 900 };

function unloadedVisibleCovers(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const inView = (el: Element) => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.right > 0 &&
        r.left < innerWidth
      );
    };
    return [...document.querySelectorAll('[data-testid="media-artwork"]')]
      .filter(inView)
      .filter((el) => {
        const img = el.querySelector('img');
        return (
          !img ||
          !img.complete ||
          img.naturalWidth === 0 ||
          Number(getComputedStyle(img).opacity) < 1
        );
      }).length;
  });
}

test('listen shows a loaded cover on every visible card, before and after scrolling', async ({
  page,
}) => {
  await page.setViewportSize(VIEWPORT);
  await page.goto('/');
  await settle(page);
  await expect
    .poll(() => unloadedVisibleCovers(page), { timeout: 20_000 })
    .toBe(0);
  for (let step = 0; step < 6; step++) {
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(400);
    await expect
      .poll(() => unloadedVisibleCovers(page), { timeout: 20_000 })
      .toBe(0);
  }
});
