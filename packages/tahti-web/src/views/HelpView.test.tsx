// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { HelpArticleView, HelpHubView } from './HelpView';

async function renderWith(component: () => React.ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('HelpView', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en_US');
  });

  it('lists every guide group on the hub', async () => {
    await renderWith(() => <HelpHubView />);
    expect(
      screen.getByRole('heading', { name: 'Start here' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Artist guide/ })).toHaveAttribute(
      'href',
      '/help/for-artists',
    );
  });

  it('links the hub to the feedback form', async () => {
    await renderWith(() => <HelpHubView />);
    expect(screen.getByRole('link', { name: 'Send feedback' })).toHaveAttribute(
      'href',
      '/help/support',
    );
  });

  it('filters guides by search', async () => {
    await renderWith(() => <HelpHubView />);
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search help guides' }),
      'Soulseek',
    );
    expect(
      screen.getByRole('link', { name: /Local files and Soulseek/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Artist guide/ })).toBeNull();
  });

  it('shows each screenshot inside the guide section it illustrates', async () => {
    await renderWith(() => <HelpArticleView slug="broadcast" />);
    const links = screen.getAllByTestId('help-screen-link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/studio/broadcast',
      '/studio/go-live',
    ]);
    expect(links[0]!.closest('#section-1')).not.toBeNull();
    expect(links[1]!.closest('#section-4')).not.toBeNull();
    expect(screen.queryByTestId('help-screens')).toBeNull();
    expect(
      screen.getByRole('img', { name: 'Screenshot of /studio/broadcast' }),
    ).toHaveAttribute('src', '/help-screens/broadcast-1.jpg');
  });

  it('turns page paths in a guide into links', async () => {
    await renderWith(() => <HelpArticleView slug="getting-around" />);
    const links = screen.getAllByTestId('help-line-link');
    expect(links.map((link) => link.getAttribute('href'))).toContain(
      '/what-is-it',
    );
  });

  it('switches an article to Finnish from the language toggle', async () => {
    await renderWith(() => <HelpArticleView slug="for-artists" />);
    expect(
      screen.getByRole('heading', { name: 'Artist gallery' }),
    ).toBeInTheDocument();
    await act(async () => {
      await userEvent.click(screen.getByRole('radio', { name: 'Suomi' }));
    });
    expect(
      await screen.findByRole('heading', { name: 'Artistigalleria' }),
    ).toBeInTheDocument();
  });
});
