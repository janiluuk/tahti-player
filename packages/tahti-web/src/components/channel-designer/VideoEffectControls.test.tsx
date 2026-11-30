import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { VideoEffectControls } from './VideoEffectControls';

afterEach(cleanup);

describe('VideoEffectControls', () => {
  it('starts an effect with default tuning', async () => {
    const onChange = vi.fn();
    render(<VideoEffectControls effect={null} onChange={onChange} />);
    expect(screen.queryByRole('switch')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Video effect/ }));
    fireEvent.click(
      await screen.findByRole('option', { name: 'Kaleidoscope' }),
    );
    expect(onChange).toHaveBeenLastCalledWith({
      id: 'KALEIDOSCOPE',
      intensity: 1,
      speed: 1,
      audioReactive: true,
    });
  });

  it('turns audio reaction off and removes the effect', async () => {
    const onChange = vi.fn();
    const effect = {
      id: 'LIQUID' as const,
      intensity: 1.2,
      speed: 0.8,
      audioReactive: true,
    };
    render(<VideoEffectControls effect={effect} onChange={onChange} />);

    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith({
      ...effect,
      audioReactive: false,
    });

    fireEvent.click(screen.getByRole('button', { name: /Video effect/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'None' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
