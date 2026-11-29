import { expect, type Locator, type Page } from '@playwright/test';

/** Confirms the crop step every image upload opens. Pass `next`, the
 * control used right after, when it sits in a dialog under the crop dialog:
 * that dialog stays inert until the crop dialog's exit animation ends. */
export async function confirmImageCrop(page: Page, next?: Locator) {
  const crop = page.getByRole('dialog', { name: 'Crop image' });
  await crop.getByRole('button', { name: 'Use image' }).click();
  await expect(crop).toBeHidden();
  if (next) {
    await expect
      .poll(() => next.evaluate((element) => element.closest('[inert]')))
      .toBeNull();
  }
}
