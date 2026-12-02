// @vitest-environment jsdom
import { act, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { renderWithRouter } from '../test/renderWithRouter';
import { joinKindFromParam, JoinView } from './JoinView';

vi.mock('./ListenView', () => ({ ListenView: () => <p>listen</p> }));

afterEach(() => {
  cleanup();
  useAuthModalStore.setState({ isOpen: false, joinKind: null });
});

describe('joinKindFromParam', () => {
  it('maps ?as= to the Join account type', () => {
    expect(joinKindFromParam('artist')).toBe('SINGLE');
    expect(joinKindFromParam('band')).toBe('COLLECTIVE');
    expect(joinKindFromParam('listener')).toBe('LISTENER');
    expect(joinKindFromParam('admin')).toBeUndefined();
    expect(joinKindFromParam(undefined)).toBeUndefined();
  });
});

describe('JoinView', () => {
  it('opens the Join dialog with the preselected type and keeps the URL', async () => {
    useAuthStore.setState({ user: null, hydrated: true });
    const { router } = await renderWithRouter(<JoinView />, {
      at: '/?as=listener',
    });

    expect(useAuthModalStore.getState()).toMatchObject({
      isOpen: true,
      mode: 'join',
      joinKind: 'LISTENER',
    });
    expect(router.state.location.searchStr).toBe('?as=listener');
  });

  it('returns to Listen when the visitor dismisses the dialog', async () => {
    useAuthStore.setState({ user: null, hydrated: true });
    const { router } = await renderWithRouter(<JoinView />, {
      at: '/?as=artist',
    });
    await act(async () => {
      useAuthModalStore.getState().close();
    });
    expect(router.state.location.searchStr).toBe('');
  });
});
