// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StudioSound } from '../api/studio-types';
import { StudioSoundRowMenu } from './StudioSoundRowMenu';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useNavigate: () => vi.fn(),
}));

afterEach(cleanup);

describe('StudioSoundRowMenu', () => {
  it('makes the More button the menu trigger', () => {
    render(
      <StudioSoundRowMenu
        item={{ id: 's1', title: 'Late Session' } as StudioSound}
        busy={false}
        hasEmbed={false}
        onTogglePin={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const button = screen.getByRole('button', {
      name: 'More actions for Late Session',
    });
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('offers Make public for a private track and publishes only after confirming', async () => {
    const onMakePublic = vi.fn();
    render(
      <StudioSoundRowMenu
        item={
          {
            id: 's2',
            title: 'Night Sketch',
            status: 'READY',
            isPublic: false,
          } as StudioSound
        }
        busy={false}
        hasEmbed={false}
        onTogglePin={vi.fn()}
        onDelete={vi.fn()}
        onMakePublic={onMakePublic}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'More actions for Night Sketch' }),
    );
    await userEvent.click(await screen.findByText('Make public'));
    expect(onMakePublic).not.toHaveBeenCalled();
    expect(await screen.findByText('Make “Night Sketch” public?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Make public' }));
    expect(onMakePublic).toHaveBeenCalledTimes(1);
  });

  it('has no Make public for a track that is already public', async () => {
    render(
      <StudioSoundRowMenu
        item={
          {
            id: 's3',
            title: 'Out Now',
            status: 'READY',
            isPublic: true,
          } as StudioSound
        }
        busy={false}
        hasEmbed={false}
        onTogglePin={vi.fn()}
        onDelete={vi.fn()}
        onMakePublic={vi.fn()}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'More actions for Out Now' }),
    );
    await screen.findByText('Pin to page');

    expect(screen.queryByText('Make public')).toBeNull();
  });
});
