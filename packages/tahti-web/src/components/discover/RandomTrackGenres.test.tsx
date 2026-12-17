// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RandomTrackGenres } from './RandomTrackGenres';

const renderWidget = (
  props: Partial<Parameters<typeof RandomTrackGenres>[0]>,
) =>
  render(
    <RandomTrackGenres
      genres={[]}
      onChange={vi.fn()}
      onShuffle={vi.fn()}
      reverse={false}
      onReverseChange={vi.fn()}
      {...props}
    />,
  );

describe('RandomTrackGenres reverse toggle', () => {
  afterEach(() => {
    cleanup();
  });

  it('is off and disabled until a genre is picked', () => {
    renderWidget({ genres: [] });
    const toggle = screen.getByRole('button', {
      name: 'Something different',
    });
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('flips the reverse flag when a genre is picked', () => {
    const onReverseChange = vi.fn();
    renderWidget({ genres: ['Techno'], onReverseChange });
    const toggle = screen.getByRole('button', {
      name: 'Something different',
    });
    expect(toggle).toBeEnabled();
    fireEvent.click(toggle);
    expect(onReverseChange).toHaveBeenCalledWith(true);
  });

  it('shows the pressed state when reverse is on', () => {
    renderWidget({ genres: ['Techno'], reverse: true });
    expect(
      screen.getByRole('button', { name: 'Something different' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
