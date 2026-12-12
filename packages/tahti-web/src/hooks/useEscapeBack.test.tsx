// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useEscapeBack } from './useEscapeBack';

function Detail() {
  useEscapeBack();
  return (
    <div>
      <h1>Detail</h1>
      <input aria-label="Comment" />
    </div>
  );
}

function setup(initial: string[]) {
  const root = createRootRoute({ component: () => <Outlet /> });
  const list = createRoute({
    getParentRoute: () => root,
    path: '/discover',
    component: () => (
      <Link to="/events/$id" params={{ id: 'e1' }}>
        Open
      </Link>
    ),
  });
  const detail = createRoute({
    getParentRoute: () => root,
    path: '/events/$id',
    component: Detail,
  });
  const router = createRouter({
    routeTree: root.addChildren([list, detail]),
    history: createMemoryHistory({ initialEntries: initial }),
  });
  render(<RouterProvider router={router} />);
  return router;
}

const esc = (target: Element | Window = window) =>
  act(async () => {
    fireEvent.keyDown(target, { key: 'Escape' });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe('useEscapeBack', () => {
  afterEach(() => document.body.replaceChildren());

  it('goes back to the listing with its filters on Escape', async () => {
    const router = setup(['/discover?tab=events&allEvents=true']);
    fireEvent.click(await screen.findByRole('link', { name: 'Open' }));
    await screen.findByRole('heading', { name: 'Detail' });
    await esc();
    await screen.findByRole('link', { name: 'Open' });
    expect(router.state.location.href).toBe(
      '/discover?tab=events&allEvents=true',
    );
  });

  it('leaves Escape alone while typing or with a dialog open', async () => {
    const router = setup(['/discover']);
    fireEvent.click(await screen.findByRole('link', { name: 'Open' }));
    await screen.findByRole('heading', { name: 'Detail' });
    await esc(screen.getByRole('textbox', { name: 'Comment' }));
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    await esc();
    dialog.remove();
    expect(router.state.location.pathname).toBe('/events/e1');
  });

  it('does nothing on a page opened from a direct link', async () => {
    const router = setup(['/events/e1']);
    await screen.findByRole('heading', { name: 'Detail' });
    await esc();
    expect(router.state.location.pathname).toBe('/events/e1');
  });
});
