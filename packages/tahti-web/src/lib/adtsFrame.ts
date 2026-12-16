const SAMPLE_RATE_INDEX: Record<number, number> = {
  96000: 0,
  88200: 1,
  64000: 2,
  48000: 3,
  44100: 4,
  32000: 5,
  24000: 6,
  22050: 7,
  16000: 8,
  12000: 9,
  11025: 10,
  8000: 11,
};

const ADTS_HEADER_BYTES = 7;
const AAC_LC_PROFILE = 1;

export function adtsFrame(
  payload: Uint8Array,
  sampleRate: number,
  channels: number,
): Uint8Array<ArrayBuffer> | null {
  const rateIndex = SAMPLE_RATE_INDEX[sampleRate];
  if (rateIndex === undefined || channels < 1 || channels > 7) {
    return null;
  }
  const length = payload.byteLength + ADTS_HEADER_BYTES;
  if (length > 0x1fff) {
    return null;
  }
  const frame = new Uint8Array(length);
  frame[0] = 0xff;
  frame[1] = 0xf1;
  frame[2] =
    (AAC_LC_PROFILE << 6) | (rateIndex << 2) | ((channels >> 2) & 0x01);
  frame[3] = ((channels & 0x03) << 6) | ((length >> 11) & 0x03);
  frame[4] = (length >> 3) & 0xff;
  frame[5] = ((length & 0x07) << 5) | 0x1f;
  frame[6] = 0xfc;
  frame.set(payload, ADTS_HEADER_BYTES);
  return frame;
}
