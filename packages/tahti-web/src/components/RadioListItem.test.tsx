// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithRouter } from '../test/renderWithRouter';
import { RadioListItem } from './RadioListItem';

const prefetchHls = vi.fn();

vi.mock('../lib/hlsLoader', () => ({
  prefetchHls: (...args: unknown[]) => prefetchHls(...args),
}));

describe('RadioListItem HLS prefetch', () => {
  afterEach(() => {
    cleanup();
    prefetchHls.mockClear();
  });

  it('prefetches HLS on pointer enter and focus when playable', async () => {
    const { container } = await renderWithRouter(
      <RadioListItem
        name="Tahti Radio"
        subtitle="Live"
        isPlaying={false}
        onTogglePlay={() => {}}
      />,
    );
    const target = container.querySelector('.relative.z-10');
    expect(target).toBeTruthy();
    fireEvent.pointerEnter(target!);
    fireEvent.focus(target!);
    expect(prefetchHls).toHaveBeenCalled();
  });

  it('skips prefetch when the stream is disabled', async () => {
    const { container } = await renderWithRouter(
      <RadioListItem
        name="Tahti Radio"
        subtitle="Off air"
        isPlaying={false}
        disabled
        onTogglePlay={() => {}}
      />,
    );
    const target = container.querySelector('.relative.z-10');
    fireEvent.pointerEnter(target!);
    expect(prefetchHls).not.toHaveBeenCalled();
    expect(screen.getByText('Tahti Radio')).toBeTruthy();
  });
});
