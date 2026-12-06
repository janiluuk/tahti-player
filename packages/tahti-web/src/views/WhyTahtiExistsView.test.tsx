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

import { WhyTahtiExistsView } from './WhyTahtiExistsView';

async function renderView() {
  const router = createRouter({
    routeTree: createRootRoute({ component: WhyTahtiExistsView }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('WhyTahtiExistsView', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en_US');
  });

  it('maps each broken-streaming problem to what Tahti does instead', async () => {
    await renderView();

    expect(
      screen.getByRole('heading', { name: 'Why Tahti exists', level: 1 }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: 'It’s not just you: music streaming is broken.',
        level: 2,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Fake features', level: 3 }),
    ).toBeVisible();
    expect(screen.getByText(/Crediting someone links to them/)).toBeVisible();
    expect(
      screen.getByRole('link', { name: /Music Streaming Is Broken Now/ }),
    ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=plleJ0Zv0Ww');
    expect(screen.getByRole('link', { name: 'What is Tahti' })).toHaveAttribute(
      'href',
      '/what-is-it',
    );
  });
});
