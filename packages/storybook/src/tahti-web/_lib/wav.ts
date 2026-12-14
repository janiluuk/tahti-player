/** A 16-bit stereo PCM WAV of the given samples, for stories that need a
 * real, decodable audio file. */
export function encodeWavPcm16(
  stereo: { left: ArrayLike<number>; right: ArrayLike<number> },
  sampleRate: number,
): ArrayBuffer {
  const frames = stereo.left.length;
  const dataSize = frames * 4;
  const view = new DataView(new ArrayBuffer(44 + dataSize));
  let offset = 0;
  const text = (s: string) => {
    for (const char of s) {
      view.setUint8(offset++, char.charCodeAt(0));
    }
  };
  const u32 = (v: number) => {
    view.setUint32(offset, v, true);
    offset += 4;
  };
  const u16 = (v: number) => {
    view.setUint16(offset, v, true);
    offset += 2;
  };
  const sample = (v: number) => {
    const clamped = Math.max(-1, Math.min(1, v));
    view.setInt16(
      offset,
      Math.round(clamped * (clamped < 0 ? 0x8000 : 0x7fff)),
      true,
    );
    offset += 2;
  };
  text('RIFF');
  u32(36 + dataSize);
  text('WAVE');
  text('fmt ');
  u32(16);
  u16(1);
  u16(2);
  u32(sampleRate);
  u32(sampleRate * 4);
  u16(4);
  u16(16);
  text('data');
  u32(dataSize);
  for (let i = 0; i < frames; i++) {
    sample(stereo.left[i] ?? 0);
    sample(stereo.right[i] ?? 0);
  }
  return view.buffer;
}
