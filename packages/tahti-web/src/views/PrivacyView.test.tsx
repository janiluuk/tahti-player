// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PrivacyView } from './PrivacyView';

describe('PrivacyView', () => {
  afterEach(cleanup);

  it('says what listening statistics store and what artists see', async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: PrivacyView }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    expect(screen.getByText('Listening statistics')).toBeTruthy();
    const body = screen.getByText(/For each listening session we store/);
    expect(body.textContent).toContain(
      'The IP address and the full user agent are not stored',
    );
    expect(body.textContent).toContain('at least five listens');
  });

  it('says sign-in IP and country stay with the device session', async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: PrivacyView }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    expect(screen.getByText('Signed-in devices')).toBeTruthy();
    const body = screen.getByText(/When you sign in we keep the IP address/);
    expect(body.textContent).toContain('Settings → Security → Devices');
    expect(body.textContent).toContain('deleted when that session ends');
  });

  it('lists every cookie and the download ID kept in the browser', async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: PrivacyView }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    expect(screen.getByText('Cookies and browser storage')).toBeTruthy();
    for (const name of [
      'tahti_session',
      'tahti_refresh',
      'tahti_csrf',
      'tahti_listener_fp',
    ]) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });

  it('names hCaptcha among the services that receive data', async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: PrivacyView }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    const item = screen.getByText('hCaptcha').closest('li');
    expect(item?.textContent).toContain('sign-in, sign-up');
    expect(item?.textContent).toContain('IP address and browser details');
  });

  it('says where to download your data and what the export holds', async () => {
    const router = createRouter({
      routeTree: createRootRoute({ component: PrivacyView }),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });
    await act(async () => {
      render(<RouterProvider router={router} />);
    });
    const item = screen.getByText('Portability').closest('li');
    expect(item?.textContent).toContain('Settings → Account → Data export');
    expect(item?.textContent).toContain('releases with their tracks');
    expect(item?.textContent).toContain('your votes');
    expect(item?.textContent).toContain('listening sessions');
    expect(item?.textContent).toContain('venues you run');
    expect(item?.textContent).toContain('restrictions the board');
    expect(item?.textContent).toContain('API tokens');
    expect(item?.textContent).toContain('green-room invites');
    expect(item?.textContent).toContain('email address change requests');
    expect(item?.textContent).toContain('notification and visibility settings');
  });
});
