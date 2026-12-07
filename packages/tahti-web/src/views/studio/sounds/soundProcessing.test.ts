import { describe, expect, it } from 'vitest';

import { isProcessingSound } from './soundProcessing';

describe('isProcessingSound', () => {
  it('is processing while the audio is not ready', () => {
    expect(isProcessingSound({ status: 'PENDING', peaks: null })).toBe(true);
    expect(isProcessingSound({ status: 'PROCESSING' })).toBe(true);
  });

  it('stays processing until the waveform exists', () => {
    expect(isProcessingSound({ status: 'READY', peaks: null })).toBe(true);
    expect(isProcessingSound({ status: 'READY', peaks: [0.1, 0.4] })).toBe(
      false,
    );
  });

  it('treats an empty waveform, an unknown one and embeds as done', () => {
    expect(isProcessingSound({ status: 'READY', peaks: [] })).toBe(false);
    expect(isProcessingSound({ status: 'READY' })).toBe(false);
    expect(
      isProcessingSound({
        status: 'PROCESSING',
        embedProvider: 'HEARTHIS',
        peaks: null,
      }),
    ).toBe(false);
  });

  it('never calls a failed track processing', () => {
    expect(isProcessingSound({ status: 'ERROR', peaks: null })).toBe(false);
  });
});
