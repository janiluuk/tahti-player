import { describe, expect, it } from 'vitest';

import { crc8, crc16, encodeFlac } from './flacEncoder';

const CHECK = new TextEncoder().encode('123456789');

describe('flac checksums', () => {
  it('matches the CRC-8 check value for poly 0x07', () => {
    expect(crc8(CHECK)).toBe(0xf4);
  });

  it('matches the CRC-16 check value for poly 0x8005', () => {
    expect(crc16(CHECK)).toBe(0xfee8);
  });
});

describe('encodeFlac', () => {
  it('writes a stream header with STREAMINFO for the sample rate and channels', () => {
    const left = Float32Array.from({ length: 5000 }, (_, i) =>
      Math.sin(i / 10),
    );
    const right = Float32Array.from({ length: 5000 }, (_, i) =>
      Math.cos(i / 10),
    );
    const bytes = encodeFlac([left, right], 44_100);
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('fLaC');
    expect(bytes[4]).toBe(0x80);
    expect(bytes[7]).toBe(34);
    const sampleRate = (bytes[18] << 12) | (bytes[19] << 4) | (bytes[20] >> 4);
    expect(sampleRate).toBe(44_100);
    expect(((bytes[20] >> 1) & 0x07) + 1).toBe(2);
  });

  it('encodes an empty signal as a bare header', () => {
    const bytes = encodeFlac([new Float32Array(0)], 48_000);
    expect(bytes.length).toBe(4 + 4 + 34);
  });

  it('appends a VORBIS_COMMENT metadata block when tags are provided', () => {
    const bytes = encodeFlac([new Float32Array(0)], 48_000, {
      title: 'Night Drive',
      artist: 'Aurora Drift',
    });
    expect(bytes[4]).toBe(0x00);
    expect(bytes[4 + 4 + 34]).toBe(0x84);
    expect(new TextDecoder().decode(bytes.subarray(4 + 4 + 34))).toContain(
      'TITLE=Night Drive',
    );
  });
});
