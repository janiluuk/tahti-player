// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BroadcastControls } from './BroadcastControls';
import type { TopNavState } from './useTopNavState';

let container: HTMLDivElement;
let root: Root;

function navFor(
  pathname: string,
  broadcastTone: TopNavState['broadcastTone'] = 'idle',
): TopNavState {
  const noop = () => {};
  return {
    pathname,
    broadcastOpen: false,
    setBroadcastOpen: noop,
    setStreamManagerOpen: noop,
    setBookingCalendarOpen: noop,
    setMessagesOpen: noop,
    setNotificationsOpen: noop,
    broadcast: { kind: 'idle', label: 'Offline' },
    broadcastTone,
    broadcastToneClass: '',
  } as unknown as TopNavState;
}

async function renderControls(nav: TopNavState) {
  const rootRoute = createRootRoute({
    component: () => <BroadcastControls nav={nav} />,
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  await act(async () => {
    root.render(<RouterProvider router={router} />);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

const golive = () => container.querySelector('[data-tour-id="topbar-golive"]');
const upload = () => container.querySelector('[data-tour-id="topbar-upload"]');

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('BroadcastControls', () => {
  it('shows Go live and Upload outside Studio', async () => {
    await renderControls(navFor('/library'));
    expect(golive()).toBeTruthy();
    expect(upload()).toBeTruthy();
  });

  it('leaves both out on Studio home, which has its own buttons', async () => {
    await renderControls(navFor('/studio'));
    expect(golive()).toBeNull();
    expect(upload()).toBeNull();
  });

  it('keeps the live status on Studio home while a broadcast is on', async () => {
    await renderControls(navFor('/studio', 'healthy'));
    expect(golive()).toBeTruthy();
    expect(upload()).toBeNull();
  });

  it('leaves Upload out on the tracks page', async () => {
    await renderControls(navFor('/studio/sounds'));
    expect(golive()).toBeTruthy();
    expect(upload()).toBeNull();
  });
});
