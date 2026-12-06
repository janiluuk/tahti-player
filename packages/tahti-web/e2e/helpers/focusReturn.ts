import { expect, type Locator, type Page } from '@playwright/test';

/** Closes a dialog then asserts keyboard focus returned to `opener`. */
export async function expectFocusReturns(
  page: Page,
  opener: Locator,
  close: () => Promise<void>,
): Promise<void> {
  await expect(opener).not.toBeFocused();
  await close();
  await expect(opener).toBeFocused();
}
