import { describe, expect, it } from 'vitest';

import { peaksToWaveSurfer } from './peaks';

describe('peaksToWaveSurfer', () => {
  it('stretches the loudest bar to full height by default', () => {
    expect(peaksToWaveSurfer([0, 50, 100])).toEqual([[0, 0.5, 1]]);
  });

  it('keeps a fixed scale so two waveforms compare', () => {
    expect(peaksToWaveSurfer([0, 51, 102], 255)).toEqual([[0, 0.2, 0.4]]);
  });
});
