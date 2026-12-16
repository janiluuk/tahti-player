import { expect, test } from '@playwright/test';

const findPlayerBar = `(() => [...document.querySelectorAll('*')].find((el) => getComputedStyle(el).viewTransitionName === 'player-bar') ?? null)()`;

test('the player bar keeps its own view transition and stays visible across event navigation', async ({
  page,
}) => {
  await page.goto('/listen');
  await page.locator('button[aria-label^="Play"]').first().click();
  await expect(
    page.locator('button[aria-label^="Pause"]').first(),
  ).toBeVisible();

  await page.evaluate(`window.__tahtiPlayerBar = ${findPlayerBar}`);
  expect(await page.evaluate(`window.__tahtiPlayerBar !== null`)).toBe(true);
  const heightBefore = await page.evaluate(
    `window.__tahtiPlayerBar.getBoundingClientRect().height`,
  );

  const navigate = (path: string) =>
    page.evaluate((to) => {
      history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }, path);

  await navigate('/events/evt-mock-1');
  await expect(page).toHaveURL(/\/events\/evt-mock-1$/);
  await page.waitForTimeout(600);
  await navigate('/discover?tab=events');
  await page.waitForTimeout(600);

  expect(
    await page.evaluate(`window.__tahtiPlayerBar === ${findPlayerBar}`),
  ).toBe(true);
  const box = await page.evaluate(`(() => {
    const r = window.__tahtiPlayerBar.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, height: r.height, viewport: window.innerHeight };
  })()`);
  expect(box).toMatchObject({ height: heightBefore });
  expect(box.bottom).toBeLessThanOrEqual(box.viewport);
});
