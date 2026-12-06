import { expect, test } from '@playwright/test';

import { waitForE2eHooks } from './helpers/e2eHooks';

const PROBE_PATH = '/api/e2e/prefer-tokens-probe';

async function enablePreferTokens(
  page: import('@playwright/test').Page,
  dropCookie = false,
) {
  await page.addInitScript(
    ({ drop }) => {
      localStorage.setItem('tahti.auth.preferTokens', '1');
      if (drop) {
        localStorage.setItem('tahti.auth.dropCookieSession', '1');
      } else {
        localStorage.removeItem('tahti.auth.dropCookieSession');
      }
    },
    { drop: dropCookie },
  );
}

async function probeWithCredentials(
  page: import('@playwright/test').Page,
  path: string,
) {
  await waitForE2eHooks(page);
  return page.evaluate(async (probePath) => {
    await window.__tahtiE2e?.setAuthAccessToken('e2e-access-token');
    const credentials: string[] = [];
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = String(input);
      if (url.includes(probePath)) {
        credentials.push(String(init?.credentials ?? 'same-origin'));
      }
      return original(input, init);
    };
    try {
      const result = (await window.__tahtiE2e?.probeGetJson(probePath)) ?? null;
      return { result, credentials };
    } finally {
      window.fetch = original;
    }
  }, path);
}

test('prefer-tokens sends the bearer first and falls back to the cookie on 401', async ({
  page,
}) => {
  await enablePreferTokens(page, false);
  let hits = 0;

  await page.route(`**${PROBE_PATH}`, async (route) => {
    hits += 1;
    if (hits === 1) {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unauthorized' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.goto('/');
  const { result, credentials } = await probeWithCredentials(page, PROBE_PATH);

  expect(result).toEqual({ ok: true, data: { ok: true } });
  expect(credentials).toEqual(['omit', 'include']);
  expect(hits).toBe(2);
});

test('drop-cookie keeps prefer-tokens on the bearer and does not retry with a cookie', async ({
  page,
}) => {
  await enablePreferTokens(page, true);
  let hits = 0;

  await page.route(`**${PROBE_PATH}`, async (route) => {
    hits += 1;
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'Unauthorized' }),
    });
  });

  await page.goto('/');
  const { result, credentials } = await probeWithCredentials(page, PROBE_PATH);

  expect(result?.ok).toBe(false);
  expect(credentials).toEqual(['omit']);
  expect(hits).toBe(1);
});

test('prefer-tokens localStorage flags are readable after load', async ({
  page,
}) => {
  await enablePreferTokens(page, true);
  await page.goto('/');
  const flags = await page.evaluate(() => ({
    prefer: localStorage.getItem('tahti.auth.preferTokens'),
    drop: localStorage.getItem('tahti.auth.dropCookieSession'),
  }));
  expect(flags).toEqual({ prefer: '1', drop: '1' });
});
