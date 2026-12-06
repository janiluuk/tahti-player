import { waitFor } from '@testing-library/react';
import { expect } from 'vitest';

/** Closes a dialog then asserts focus returned to `opener`. */
export async function expectFocusReturns(
  opener: HTMLElement,
  close: () => void | Promise<void>,
): Promise<void> {
  expect(document.activeElement).not.toBe(opener);
  await close();
  await waitFor(() => {
    expect(document.activeElement).toBe(opener);
  });
}
