import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AbCompare } from './AbCompare';

const labels = {
  play: 'Play',
  pause: 'Pause',
  compare: 'Compare versions',
  listening: 'Listening',
};

function setup(onSideChange = vi.fn()) {
  render(
    <AbCompare
      a={{
        label: 'Original',
        description: 'As uploaded',
        src: 'https://x/a.mp3',
      }}
      b={{ label: 'Mastered', src: 'https://x/b.wav' }}
      durationSec={200}
      peaks={[0.2, 0.5, 0.9]}
      labels={labels}
      onSideChange={onSideChange}
    />,
  );
  const audioA = screen.getByTestId('ab-compare-audio-a') as HTMLAudioElement;
  const audioB = screen.getByTestId('ab-compare-audio-b') as HTMLAudioElement;
  return { audioA, audioB, onSideChange };
}

describe('AbCompare', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(
      () => undefined,
    );
  });

  it('plays both in step with only the chosen side audible', async () => {
    const { audioA, audioB } = setup();
    expect(screen.getByTestId('ab-compare-a')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(audioA.muted).toBe(false);
    expect(audioB.muted).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(screen.getByText('Listening')).toBeInTheDocument();
  });

  it('switches sides at the same position, by click or by key', async () => {
    const { audioA, audioB, onSideChange } = setup();
    audioA.currentTime = 42;
    await userEvent.click(screen.getByTestId('ab-compare-b'));
    expect(screen.getByTestId('ab-compare-b')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(audioB.currentTime).toBe(42);
    expect(audioB.muted).toBe(false);
    expect(audioA.muted).toBe(true);
    expect(onSideChange).toHaveBeenCalledWith('b');

    fireEvent.keyDown(screen.getByTestId('ab-compare'), { key: 'a' });
    expect(screen.getByTestId('ab-compare-a')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(onSideChange).toHaveBeenLastCalledWith('a');
  });

  it('stacks both waveforms when the master has its own peaks', () => {
    render(
      <AbCompare
        a={{ label: 'Original', src: 'https://x/a.mp3' }}
        b={{ label: 'Mastered', src: 'https://x/b.wav' }}
        durationSec={200}
        peaks={[40, 120, 160]}
        peaksB={[90, 230, 255]}
        labels={labels}
      />,
    );
    expect(screen.getByTestId('ab-compare-wave-a')).toHaveAttribute(
      'data-active',
      'true',
    );
    expect(screen.getByTestId('ab-compare-wave-b')).not.toHaveAttribute(
      'data-active',
    );
    fireEvent.click(screen.getByTestId('ab-compare-b'));
    expect(screen.getByTestId('ab-compare-wave-b')).toHaveAttribute(
      'data-active',
      'true',
    );
  });
});
