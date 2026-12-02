// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithRouter } from '../../../test/renderWithRouter';
import { UploadedNextSteps } from './UploadedNextSteps';

const base = {
  soundId: 's1',
  isPublic: true,
  inRotation: false,
  processing: false,
  canAddToRelease: true,
  onAddToRelease: () => undefined,
  onDismiss: () => undefined,
};

describe('UploadedNextSteps', () => {
  it('says a public upload is live, in the rotation, and offers its link first', async () => {
    await renderWithRouter(
      <UploadedNextSteps {...base} inRotation processing />,
    );
    expect(screen.getByText('Your track is public')).toBeInTheDocument();
    expect(
      screen.getByText(/plays in your 24\/7 rotation/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/goes live as soon as processing finishes/),
    ).toBeInTheDocument();
    const actions = screen
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(actions[0]).toBe('Copy track link');
    expect(screen.getByRole('link', { name: 'Go live' })).toHaveAttribute(
      'href',
      '/studio/go-live',
    );
  });

  it('says a private upload is only for the artist and has no share link', async () => {
    await renderWithRouter(<UploadedNextSteps {...base} isPublic={false} />);
    expect(screen.getByText('Your track is private')).toBeInTheDocument();
    expect(screen.getByText(/Only you can hear it/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Copy track link' }),
    ).not.toBeInTheDocument();
  });

  it('hands Add to release and Dismiss back to the page', async () => {
    const onAddToRelease = vi.fn();
    const onDismiss = vi.fn();
    await renderWithRouter(
      <UploadedNextSteps
        {...base}
        onAddToRelease={onAddToRelease}
        onDismiss={onDismiss}
      />,
    );
    await act(async () =>
      fireEvent.click(
        screen.getByRole('button', { name: 'Add to a release or playlist' }),
      ),
    );
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' })),
    );
    expect(onAddToRelease).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('leaves out Add to release for clips', async () => {
    await renderWithRouter(
      <UploadedNextSteps {...base} canAddToRelease={false} />,
    );
    expect(
      screen.queryByRole('button', { name: 'Add to a release or playlist' }),
    ).not.toBeInTheDocument();
  });
});
