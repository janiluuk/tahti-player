// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioFansView } from './StudioFansView';

beforeEach(() => {
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'artist@tahti.live',
      username: 'artist',
      displayName: 'An Artist',
      role: 'ARTIST',
      isBoard: false,
      isMember: true,
      channel: { slug: 'artist', state: 'OFFLINE' },
    },
    hydrated: true,
    loading: false,
    profileLoaded: true,
  } as never);
});

afterEach(async () => {
  cleanup();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
  await i18n.changeLanguage('en_US');
});

describe('StudioFansView', () => {
  it('reads its strings from the studio namespace', async () => {
    await renderWithRouter(<StudioFansView />);

    expect(i18n.t('studio:studioFans.title')).toBe('Fans');
    expect(i18n.t('web:studioFans.title', { defaultValue: 'missing' })).toBe(
      'missing',
    );
    expect(
      await screen.findByRole('heading', { name: 'Fans', level: 1 }),
    ).toBeTruthy();
  });

  it('resolves every Fans hub key in English and Finnish', async () => {
    await i18n.loadLanguages('fi_FI');
    for (const lng of ['en_US', 'fi_FI'] as const) {
      const t = i18n.getFixedT(lng, 'studio');
      for (const key of [
        'title',
        'subtitle',
        'ariaLabel',
        'tabChat',
        'postsTitle',
        'newsletterTitle',
        'membershipsTitle',
        'storeTitle',
        'earningsTitle',
        'grantAppealTitle',
      ]) {
        expect(t(`studioFans.${key}`).length).toBeGreaterThan(0);
        expect(t(`studioFans.${key}`)).not.toBe(`studioFans.${key}`);
      }
    }
  });
});
