// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RadioStationActions } from './RadioHeroControls';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({
    children,
    to,
    params,
    search,
    ...rest
  }: {
    children: React.ReactNode;
    to: string;
    params?: { slug: string };
    search?: Record<string, unknown>;
    'aria-label'?: string;
    'data-testid'?: string;
    className?: string;
  }) => {
    const query = search
      ? `?${new URLSearchParams(
          Object.entries(search).map(([key, value]) => [key, String(value)]),
        ).toString()}`
      : '';
    const path = to.replace('$slug', params?.slug ?? '');
    return (
      <a href={`${path}${query}`} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock('@tahti-player/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tahti-player/ui')>();
  return {
    ...actual,
    ButtonLink: ({
      children,
      to,
      params,
      search,
      ...rest
    }: {
      children: React.ReactNode;
      to: string;
      params?: { slug?: string; stationId?: string };
      search?: Record<string, unknown>;
      'aria-label'?: string;
      'data-testid'?: string;
      className?: string;
      size?: string;
      variant?: string;
    }) => {
      const query = search
        ? `?${new URLSearchParams(
            Object.entries(search).map(([key, value]) => [key, String(value)]),
          ).toString()}`
        : '';
      const path = to
        .replace('$slug', params?.slug ?? '')
        .replace('$stationId', params?.stationId ?? '');
      return (
        <a href={`${path}${query}`} {...rest}>
          {children}
        </a>
      );
    },
    Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

describe('RadioStationActions', () => {
  afterEach(() => {
    cleanup();
  });

  it('opens the Tahti Radio station page instead of an artist channel page', () => {
    render(
      <RadioStationActions
        favorited={false}
        favoriteLabel="Add to favorites"
        unfavoriteLabel="Remove from favorites"
        onToggleFavorite={() => undefined}
        channelSlug="tahti-radio"
        openChannelLabel="Open channel"
      />,
    );

    const link = screen.getByTestId('radio-open-channel');
    expect(link.getAttribute('href')).toBe('/radio/station/tahti-radio');
    expect(link.getAttribute('href')).not.toContain('/channel/');
  });

  it('uses the active station slug for open channel', () => {
    render(
      <RadioStationActions
        favorited={false}
        favoriteLabel="Add to favorites"
        unfavoriteLabel="Remove from favorites"
        onToggleFavorite={() => undefined}
        channelSlug="northern-lights"
        openChannelLabel="Open channel"
      />,
    );

    expect(screen.getByTestId('radio-open-channel').getAttribute('href')).toBe(
      '/channel/northern-lights?view=channel',
    );
  });
});
