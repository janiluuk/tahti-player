// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Waveform } from './TrackAnalysisSection';

const PEAKS = Array.from({ length: 400 }, (_, index) => index % 255);

describe('desktop analysis Waveform', () => {
  afterEach(cleanup);

  it('draws the stored peaks with the shared waveform and its markers on top', () => {
    render(
      <Waveform
        peaks={PEAKS}
        duration={200}
        bars={[1, 3, 5]}
        cues={[{ slot: 0, position: 20, color: null, label: null } as never]}
      />,
    );
    expect(screen.getByTestId('waveform')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Waveform' }).dataset.waveform).toBe(
      'peaks',
    );
    expect(screen.getByTestId('first-beat-marker')).toBeInTheDocument();
    expect(screen.getAllByTestId('bar-line')).toHaveLength(2);
    expect(screen.getByTestId('hot-cue-marker')).toBeInTheDocument();
  });

  it('plays from the point picked on the waveform', () => {
    const onSeek = vi.fn();
    render(<Waveform peaks={PEAKS} duration={200} onSeek={onSeek} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
    expect(onSeek).toHaveBeenCalledWith(200);
  });

  it('draws nothing before analysis has peaks', () => {
    render(<Waveform peaks={[]} duration={200} />);
    expect(screen.queryByTestId('waveform')).toBeNull();
  });
});
