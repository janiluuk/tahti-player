import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as client from '../../api/client';
import { applyLocale } from '../../lib/locale';
import { renderWithRouter } from '../../test/renderWithRouter';
import { HomeNews } from './HomeNews';

const post = (id: string, headline: string, publishedAt: string) => ({
  id,
  headline,
  summary: `${headline} summary`,
  authorName: 'Board',
  publishedAt,
});

describe('HomeNews', () => {
  afterEach(async () => {
    window.localStorage.removeItem('tahti-web:discover:platform-news-only');
    await applyLocale('en_US');
  });

  it('shows the Finnish Community news heading when the locale is fi', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [post('b', 'Beta is open', '2026-10-01T00:00:00.000Z')],
      meta: { source: 'api' },
    });
    await applyLocale('fi_FI');
    await renderWithRouter(<HomeNews />);
    expect(
      await screen.findByRole('heading', { name: 'Yhteisön uutiset' }),
    ).toBeVisible();
  });

  it('filters to platform news only when the checkbox is toggled', async () => {
    const fetchSpy = vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [
        post('tahti-1', 'Tahti release', '2026-10-02T00:00:00.000Z'),
        {
          ...post('kk-1', 'Konekellari mix', '2026-10-03T00:00:00.000Z'),
          sourceKey: 'konekellari',
        },
      ],
      meta: { source: 'api' },
    });

    await renderWithRouter(<HomeNews />);
    expect(await screen.findByText('Konekellari mix')).toBeVisible();
    expect(screen.getByText('Tahti release')).toBeVisible();

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Platform news only' }),
    );
    await waitFor(() =>
      expect(fetchSpy).toHaveBeenLastCalledWith({ platformOnly: true }),
    );
    expect(screen.getByText('Tahti release')).toBeVisible();
    expect(screen.queryByText('Konekellari mix')).toBeNull();
  });

  it('keeps the Platform news only checkbox accessible when the filtered list is empty', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [
        {
          ...post('kk-1', 'Konekellari mix', '2026-10-03T00:00:00.000Z'),
          sourceKey: 'konekellari',
          authorName: 'Konekellari',
        },
      ],
      meta: { source: 'api' },
    });

    await renderWithRouter(<HomeNews />);
    expect(await screen.findByText('Konekellari')).toBeVisible();

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Platform news only' }),
    );
    expect(await screen.findByText('No news yet')).toBeVisible();
    const checkbox = screen.getByRole('checkbox', {
      name: 'Platform news only',
    });
    expect(checkbox).toBeChecked();

    await userEvent.click(checkbox);
    expect(await screen.findByText('Konekellari mix')).toBeVisible();
  });

  it('shows the newest posts first and links to all news', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [
        post('a', 'Older post', '2026-09-01T00:00:00.000Z'),
        post('b', 'Beta is open', '2026-10-01T00:00:00.000Z'),
      ],
      meta: { source: 'api' },
    });

    const { router } = await renderWithRouter(<HomeNews limit={1} />, {
      paths: ['/news'],
    });

    expect(await screen.findByText('Beta is open')).toBeVisible();
    expect(screen.queryByText('Older post')).toBeNull();
    await userEvent.click(screen.getByRole('link', { name: 'Show all news' }));
    expect(router.state.location.pathname).toBe('/news');
  });

  it('keeps room for the header buttons’ offset shadow at the row edge', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [post('b', 'Beta is open', '2026-10-01T00:00:00.000Z')],
      meta: { source: 'api' },
    });

    await renderWithRouter(<HomeNews />);

    const link = await screen.findByRole('link', { name: 'Show all news' });
    expect(link.closest('section')).toHaveClass('pr-1');
  });

  it('offers Retry when news fails to load', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [],
      meta: { source: 'mock', reason: 'Network error' },
    });

    await renderWithRouter(<HomeNews />);

    expect(await screen.findByRole('button', { name: /Retry/ })).toBeVisible();
  });

  it('shows the News pill and an empty message when there are no posts', async () => {
    vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
      data: [],
      meta: { source: 'api' },
    });

    await renderWithRouter(<HomeNews />);

    expect(await screen.findByText('No news yet')).toBeVisible();
    expect(screen.getByText('News')).toBeVisible();
  });
});

it('falls back to the news artwork when the post picture fails, as the news page does', async () => {
  vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
    data: [
      {
        ...post('broken', 'Picture is a web page', '2026-10-30T08:00:00.000Z'),
        imageUrl: 'https://tahti.live/not-an-image.jpg',
      },
    ],
    meta: { source: 'api' },
  });
  const { container } = await renderWithRouter(<HomeNews />);
  const picture = await waitFor(() => {
    const img = container.querySelector('img[src$="not-an-image.jpg"]');
    expect(img).not.toBeNull();
    return img as HTMLImageElement;
  });
  fireEvent.error(picture);
  await waitFor(() =>
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/news-opening.svg',
    ),
  );
});

it('opens the selected article in a modal with artwork and publication date', async () => {
  vi.spyOn(client, 'fetchAnnouncements').mockResolvedValue({
    data: [post('opening', 'Tahti is open', '2026-10-30T08:00:00.000Z')],
    meta: { source: 'api' },
  });
  await renderWithRouter(<HomeNews />);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Read Tahti is open' }),
  );
  // The dialog is a lazy chunk; on a loaded machine evaluating it can take
  // longer than findBy's default second.
  expect(
    await screen.findByRole('dialog', {}, { timeout: 5000 }),
  ).toBeVisible();
  expect(screen.getByTestId('news-published-at')).toHaveAttribute(
    'datetime',
    '2026-10-30T08:00:00.000Z',
  );
  expect(
    screen.getByRole('img', { name: 'Tahti is open artwork' }),
  ).toHaveAttribute('src', '/news-opening.svg');
});
