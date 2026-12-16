import { describe, expect, it } from 'vitest';

import {
  audioFormatOf,
  conversionFileName,
  conversionTargetsFor,
} from './audioConversion';

describe('conversionTargetsFor', () => {
  it('offers every lower tier for uncompressed sources', () => {
    expect(conversionTargetsFor('wav')).toEqual(['flac', 'mp3', 'aac']);
    expect(conversionTargetsFor('AIFF')).toEqual(['flac', 'mp3', 'aac']);
  });

  it('offers only lossy targets for lossless sources', () => {
    expect(conversionTargetsFor('flac')).toEqual(['mp3', 'aac']);
  });

  it('offers nothing for lossy or unknown sources', () => {
    expect(conversionTargetsFor('mp3')).toEqual([]);
    expect(conversionTargetsFor('m4a')).toEqual([]);
    expect(conversionTargetsFor(null)).toEqual([]);
  });
});

describe('audioFormatOf', () => {
  it('reads the extension of a filename, lowercased', () => {
    expect(audioFormatOf('Aurora.WAV')).toBe('wav');
    expect(audioFormatOf('wav')).toBe('wav');
    expect(audioFormatOf('no-extension.')).toBeNull();
    expect(audioFormatOf('')).toBeNull();
  });
});

describe('conversionFileName', () => {
  it('keeps the title and swaps the extension', () => {
    expect(conversionFileName('Northern Lights — Aurora', 'flac')).toBe(
      'Northern Lights  Aurora.flac',
    );
  });

  it('falls back to a generic name for an empty title', () => {
    expect(conversionFileName('???', 'mp3')).toBe('track.mp3');
  });
});
