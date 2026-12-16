import { describe, expect, it } from 'vitest';

import { adtsFrame } from './adtsFrame';

describe('adtsFrame', () => {
  it('wraps an AAC-LC access unit with a 7-byte ADTS header', () => {
    const payload = new Uint8Array(10).fill(0xab);
    const frame = adtsFrame(payload, 44_100, 2);
    expect(frame).not.toBeNull();
    expect(Array.from(frame!.subarray(0, 7))).toEqual([
      0xff, 0xf1, 0x50, 0x80, 0x02, 0x3f, 0xfc,
    ]);
    expect(Array.from(frame!.subarray(7))).toEqual(Array(10).fill(0xab));
  });

  it('refuses sample rates ADTS cannot signal', () => {
    expect(adtsFrame(new Uint8Array(4), 50_000, 2)).toBeNull();
  });
});
