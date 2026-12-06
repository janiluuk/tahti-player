// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { WhatIsItView } from './WhatIsItView';

async function renderView() {
  const router = createRouter({
    routeTree: createRootRoute({ component: WhatIsItView }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('WhatIsItView', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en_US');
  });

  it('leads with the tagline, monetize, fans and page highlights, and a link to why', async () => {
    await renderView();

    expect(
      screen.getByRole('heading', { name: 'What is Tahti', level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'Music for the sake of music, not content.',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'Earn from your work. Stay close to your fans.',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'Monetize all or some of your work',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'Stay connected to your fans',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'Your artist page, fully yours',
      }),
    ).toBeVisible();
    expect(
      screen.getByText(/MySpace on steroids/, { exact: false }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: /One place for the whole craft/ }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Why Tahti exists' }),
    ).toHaveAttribute('href', '/what-is-it/why');
    expect(
      screen.queryByRole('heading', {
        name: 'It’s not just you: music streaming is broken.',
      }),
    ).toBeNull();
    expect(
      screen.getAllByRole('link', { name: 'Join Tahti' })[0],
    ).toBeVisible();
  });
});
