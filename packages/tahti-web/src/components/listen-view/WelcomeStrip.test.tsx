import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../test/renderWithRouter';
import { WelcomeStrip } from './WelcomeStrip';

describe('WelcomeStrip', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('introduces Tahti with links onward', async () => {
    await renderWithRouter(<WelcomeStrip />);

    expect(
      screen.getByRole('heading', { name: 'Independent music, live.' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: /Join free/ })).toHaveAttribute(
      'href',
      '/join',
    );
    expect(
      screen.getByRole('link', { name: 'Tahti for artists' }),
    ).toHaveAttribute('href', '/for-artists');
  });

  it('hides for the session when closed without reading, then returns next session', async () => {
    const first = await renderWithRouter(<WelcomeStrip />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Hide this introduction' }),
    );
    expect(screen.queryByTestId('listen-welcome')).toBeNull();
    first.unmount();

    await renderWithRouter(<WelcomeStrip />);
    expect(screen.queryByTestId('listen-welcome')).toBeNull();

    sessionStorage.clear();
    await renderWithRouter(<WelcomeStrip />);
    expect(screen.getByTestId('listen-welcome')).toBeVisible();
  });

  it('stays hidden after a CTA is opened (read)', async () => {
    const first = await renderWithRouter(<WelcomeStrip />);
    fireEvent.click(screen.getByRole('link', { name: /What is Tahti/ }));
    expect(localStorage.getItem('tahti-web-welcome-read')).toBe('1');
    first.unmount();

    await renderWithRouter(<WelcomeStrip />);
    expect(screen.queryByTestId('listen-welcome')).toBeNull();
  });
});
