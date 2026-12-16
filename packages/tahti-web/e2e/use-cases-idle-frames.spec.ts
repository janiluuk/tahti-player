import { expect, test, type Page } from '@playwright/test';

import { signIn } from './helpers/auth';

const MAX_IDLE_FRAMES_PER_SECOND = 2;
const SETTLE_MS = 2500;
const SAMPLE_MS = 3000;

async function countFramesWithHardwareGl(page: Page) {
  await page.addInitScript(() => {
    for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const getParameter = C.prototype.getParameter;
      C.prototype.getParameter = function (name: number) {
        if (name === 0x1f01 || name === 0x9246) {
          return 'ANGLE (NVIDIA GeForce RTX 3060)';
        }
        return getParameter.call(this, name);
      };
    }
    const target = window as unknown as {
      __idleFrames: Record<string, number>;
    };
    target.__idleFrames = {};
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      const line = (new Error().stack ?? '').split('\n')[2] ?? '';
      const source = line.match(/\/(src|deps)\/([^?:)]+)/)?.[2] ?? 'other';
      target.__idleFrames[source] = (target.__idleFrames[source] ?? 0) + 1;
      return request(callback);
    };
  });
}

async function idleFramesPerSecond(page: Page, route: string) {
  await page.goto(route);
  await page.waitForTimeout(SETTLE_MS);
  await page.evaluate(() => {
    (window as unknown as { __idleFrames: object }).__idleFrames = {};
  });
  await page.waitForTimeout(SAMPLE_MS);
  const counts = await page.evaluate(
    () =>
      (window as unknown as { __idleFrames: Record<string, number> })
        .__idleFrames,
  );
  const perSecond = Object.fromEntries(
    Object.entries(counts).map(([source, n]) => [
      source,
      n / (SAMPLE_MS / 1000),
    ]),
  );
  const total = Object.values(perSecond).reduce((sum, n) => sum + n, 0);
  return { total, perSecond };
}

test.describe('nothing animates while nothing plays', () => {
  test.setTimeout(180_000);

  test('signed out: Listen, Radio, Discover and Events request no frames', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await countFramesWithHardwareGl(page);
    for (const route of ['/', '/radio', '/discover', '/events']) {
      const { total, perSecond } = await idleFramesPerSecond(page, route);
      expect(
        total,
        `${route} ${JSON.stringify(perSecond)}`,
      ).toBeLessThanOrEqual(MAX_IDLE_FRAMES_PER_SECOND);
    }
  });

  test('signed in: artist, track and release pages request no frames', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await countFramesWithHardwareGl(page);
    await signIn(page);
    await page.goto('/');
    await page.waitForTimeout(SETTLE_MS);
    const routes = await page.evaluate(() =>
      ['/u/', '/t/', '/r/'].map(
        (prefix) =>
          [...document.querySelectorAll('a[href]')]
            .map((link) => link.getAttribute('href') ?? '')
            .find((href) => href.startsWith(prefix)) ?? null,
      ),
    );
    expect(routes.every(Boolean), JSON.stringify(routes)).toBe(true);
    for (const route of routes as string[]) {
      const { total, perSecond } = await idleFramesPerSecond(page, route);
      expect(
        total,
        `${route} ${JSON.stringify(perSecond)}`,
      ).toBeLessThanOrEqual(MAX_IDLE_FRAMES_PER_SECOND);
    }
  });
});
