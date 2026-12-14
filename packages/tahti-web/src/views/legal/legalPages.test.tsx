// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { PrivacyEn } from './PrivacyEn';
import { PrivacyFi } from './PrivacyFi';
import { TermsEn } from './TermsEn';
import { TermsFi } from './TermsFi';

async function renderPage(Page: ComponentType) {
  const router = createRouter({
    routeTree: createRootRoute({ component: Page }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
  });
}

describe('legal pages', () => {
  afterEach(cleanup);

  it('explains the withdrawal right for fan subscriptions', async () => {
    await renderPage(TermsEn);
    const section = screen
      .getByRole('heading', {
        name: 'Fan subscriptions and your right of withdrawal',
      })
      .closest('section');
    expect(section?.textContent).toContain('14 days to withdraw');
    expect(section?.textContent).toContain('Settings → Account → Subs');
  });

  it('gives a legal basis for each purpose and names the US transfers', async () => {
    await renderPage(PrivacyEn);
    expect(screen.getByText('Contract (GDPR Art. 6(1)(b))')).toBeTruthy();
    expect(screen.getByText('Consent (Art. 6(1)(a))')).toBeTruthy();
    expect(screen.getByText(/EU–US Data\s+Privacy Framework/)).toBeTruthy();
  });

  it('has the terms in Finnish', async () => {
    await renderPage(TermsFi);
    expect(screen.getByRole('heading', { name: 'Käyttöehdot' })).toBeTruthy();
    expect(
      screen.getByRole('heading', {
        name: 'Fanitilaukset ja peruuttamisoikeus',
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'tietosuojaselosteen' }),
    ).toBeTruthy();
  });

  it('has the privacy policy in Finnish with the same sections', async () => {
    await renderPage(PrivacyFi);
    expect(
      screen.getByRole('heading', { name: 'Tietosuojaseloste' }),
    ).toBeTruthy();
    const en = await (async () => {
      cleanup();
      await renderPage(PrivacyEn);
      return screen.getAllByRole('heading', { level: 2 }).length;
    })();
    cleanup();
    await renderPage(PrivacyFi);
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(en);
    for (const name of ['tahti_session', 'tahti_refresh', 'tahti_csrf']) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });
});
