import { expect, test, type Page } from '@playwright/test';

import { waitForE2eHooks } from './helpers/e2eHooks';

const PASSWORD = 'Secure-Passw0rd';
const CAPTCHA_TOKEN = 'e2e-hcaptcha-token';

function uniqueEmail(label: string): string {
  return `${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function stubHcaptcha(page: Page): Promise<void> {
  await page.addInitScript((token) => {
    window.__TAHTI_HCAPTCHA_SITEKEY = 'e2e-site-key';
    window.hcaptcha = {
      render(container) {
        const root =
          typeof container === 'string'
            ? document.querySelector(container)
            : container;
        if (root) {
          const stub = document.createElement('div');
          stub.setAttribute('data-testid', 'hcaptcha-widget-stub');
          stub.textContent = 'hCaptcha stub';
          root.appendChild(stub);
        }
        return 'e2e-widget';
      },
      getResponse() {
        return token;
      },
      reset() {},
      remove() {},
    };
  }, CAPTCHA_TOKEN);
}

test('Join sends the hCaptcha token when a site key stub is configured', async ({
  page,
}) => {
  await stubHcaptcha(page);
  const email = uniqueEmail('hcaptcha-join');

  await page.goto('/join');
  await expect(page.getByTestId('hcaptcha-widget-stub')).toBeVisible();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Artist name').fill('Captcha Night');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toBeVisible();

  await waitForE2eHooks(page);
  const registered = await page.evaluate(
    () => window.__tahtiE2e?.lastRegisterInput() ?? null,
  );
  expect(registered).toMatchObject({
    email,
    hcaptchaToken: CAPTCHA_TOKEN,
  });
});

test('Join asks for the captcha when the stub returns no token', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__TAHTI_HCAPTCHA_SITEKEY = 'e2e-site-key';
    window.hcaptcha = {
      render(container) {
        const root =
          typeof container === 'string'
            ? document.querySelector(container)
            : container;
        if (root) {
          const stub = document.createElement('div');
          stub.setAttribute('data-testid', 'hcaptcha-widget-stub');
          root.appendChild(stub);
        }
        return 'e2e-widget';
      },
      getResponse() {
        return '';
      },
      reset() {},
      remove() {},
    };
  });

  await page.goto('/join');
  await expect(page.getByTestId('hcaptcha-widget-stub')).toBeVisible();
  await page.getByLabel('Email').fill(uniqueEmail('hcaptcha-missing'));
  await page.getByLabel('Artist name').fill('Captcha Missing');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(
    page.getByRole('alert').getByText('Complete the captcha check first.'),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Check your email' }),
  ).toHaveCount(0);
});
