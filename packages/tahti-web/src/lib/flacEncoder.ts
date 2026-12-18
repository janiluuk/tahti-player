import { buildVorbisCommentBlock, type AudioTrackTags } from './audioTags';

const BLOCK_SIZE = 4096;
const SAMPLE_BITS = 24;
const SAMPLE_SIZE_CODE = 6;
const MAX_ORDER = 4;
const MAX_PARTITION_ORDER = 3;
const MAX_RICE = 14;
const SAMPLE_SCALE = 2 ** (SAMPLE_BITS - 1) - 1;
const STREAM_INFO_BYTES = 34;

function buildCrc8Table(): Uint8Array<ArrayBuffer> {
  const table = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
    }
    table[i] = crc;
  }
  return table;
}

function buildCrc16Table(): Uint16Array {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x8005) & 0xffff : (crc << 1) & 0xffff;
    }
    table[i] = crc;
  }
  return table;
}

const CRC8_TABLE = buildCrc8Table();
const CRC16_TABLE = buildCrc16Table();

export function crc8(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc = CRC8_TABLE[crc ^ byte];
  }
  return crc;
}

export function crc16(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc = ((crc << 8) & 0xffff) ^ CRC16_TABLE[((crc >> 8) ^ byte) & 0xff];
  }
  return crc;
}

class BitWriter {
  private readonly out: number[] = [];
  private acc = 0;
  private pending = 0;

  write(value: number, count: number): void {
    if (count === 0) {
      return;
    }
    this.acc = this.acc * 2 ** count + value;
    this.pending += count;
    while (this.pending >= 8) {
      this.pending -= 8;
      const byte = Math.floor(this.acc / 2 ** this.pending);
      this.out.push(byte);
      this.acc -= byte * 2 ** this.pending;
    }
  }

  unary(zeros: number): void {
    let remaining = zeros;
    while (remaining >= 32) {
      this.write(0, 32);
      remaining -= 32;
    }
    this.write(1, remaining + 1);
  }

  align(): void {
    if (this.pending > 0) {
      this.write(0, 8 - this.pending);
    }
  }

  bytes(): Uint8Array<ArrayBuffer> {
    if (this.pending !== 0) {
      throw new Error('flac bit writer is not byte aligned');
    }
    return Uint8Array.from(this.out);
  }
}

function writeUtf8Number(writer: BitWriter, value: number): void {
  if (value < 0x80) {
    writer.write(value, 8);
    return;
  }
  let extra = 1;
  while (value >= 2 ** (5 * extra + 6)) {
    extra += 1;
  }
  const length = extra + 1;
  const lead =
    ((0xff << (8 - length)) & 0xff) | Math.floor(value / 2 ** (6 * extra));
  writer.write(lead, 8);
  for (let i = extra - 1; i >= 0; i -= 1) {
    writer.write(0x80 | (Math.floor(value / 2 ** (6 * i)) & 0x3f), 8);
  }
}

function toPcm(samples: Float32Array): Int32Array {
  const out = new Int32Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    out[i] = Math.round(clamped * SAMPLE_SCALE);
  }
  return out;
}

function fixedResidual(samples: Int32Array, order: number): Int32Array {
  const count = samples.length - order;
  const residual = new Int32Array(count);
  for (let i = 0; i < count; i += 1) {
    const at = i + order;
    let value: number;
    switch (order) {
      case 0:
        value = samples[at];
        break;
      case 1:
        value = samples[at] - samples[at - 1];
        break;
      case 2:
        value = samples[at] - 2 * samples[at - 1] + samples[at - 2];
        break;
      case 3:
        value =
          samples[at] -
          3 * samples[at - 1] +
          3 * samples[at - 2] -
          samples[at - 3];
        break;
      default:
        value =
          samples[at] -
          4 * samples[at - 1] +
          6 * samples[at - 2] -
          4 * samples[at - 3] +
          samples[at - 4];
    }
    residual[i] = value;
  }
  return residual;
}

function zigzag(residual: Int32Array): Uint32Array {
  const out = new Uint32Array(residual.length);
  for (let i = 0; i < residual.length; i += 1) {
    const value = residual[i];
    out[i] = value >= 0 ? 2 * value : -2 * value - 1;
  }
  return out;
}

function riceBits(
  values: Uint32Array,
  from: number,
  to: number,
  k: number,
): number {
  let bits = (to - from) * (k + 1);
  for (let i = from; i < to; i += 1) {
    bits += values[i] >>> k;
  }
  return bits;
}

function bestRice(
  values: Uint32Array,
  from: number,
  to: number,
): { k: number; bits: number } {
  const count = to - from;
  let sum = 0;
  for (let i = from; i < to; i += 1) {
    sum += values[i];
  }
  const mean = count > 0 ? sum / count : 0;
  const estimate = Math.min(
    MAX_RICE,
    Math.max(0, Math.floor(Math.log2(mean + 1))),
  );
  let best = { k: estimate, bits: riceBits(values, from, to, estimate) };
  for (const k of [estimate - 1, estimate + 1]) {
    if (k < 0 || k > MAX_RICE) {
      continue;
    }
    const bits = riceBits(values, from, to, k);
    if (bits < best.bits) {
      best = { k, bits };
    }
  }
  return best;
}

type PartitionCoding =
  | { escape: false; k: number; bits: number }
  | { escape: true; raw: number; bits: number };

const ESCAPE_CODE = 15;
const ESCAPE_RAW_BITS = 5;

function bitLength(value: number): number {
  let remaining = value;
  let bits = 0;
  while (remaining > 0) {
    remaining = Math.floor(remaining / 2);
    bits += 1;
  }
  return bits;
}

function bestPartitionCoding(
  residual: Int32Array,
  values: Uint32Array,
  from: number,
  to: number,
): PartitionCoding {
  const rice = bestRice(values, from, to);
  let maxAbs = 0;
  for (let i = from; i < to; i += 1) {
    maxAbs = Math.max(maxAbs, Math.abs(residual[i]));
  }
  const raw = maxAbs === 0 ? 0 : bitLength(maxAbs) + 1;
  const escapeBits = ESCAPE_RAW_BITS + (to - from) * raw;
  if (escapeBits < rice.bits) {
    return { escape: true, raw, bits: escapeBits };
  }
  return { escape: false, k: rice.k, bits: rice.bits };
}

function writeSubframe(writer: BitWriter, samples: Int32Array): void {
  let order = 0;
  let orderCost = Infinity;
  for (
    let candidate = 0;
    candidate <= MAX_ORDER && candidate < samples.length;
    candidate += 1
  ) {
    const residual = fixedResidual(samples, candidate);
    let cost = 0;
    for (const value of residual) {
      cost += Math.abs(value);
    }
    if (cost < orderCost) {
      order = candidate;
      orderCost = cost;
    }
  }
  const residual = fixedResidual(samples, order);
  const values = zigzag(residual);

  let bestPartitionOrder = 0;
  let bestPartitions: PartitionCoding[] = [];
  let bestBits = Infinity;
  for (
    let partitionOrder = 0;
    partitionOrder <= MAX_PARTITION_ORDER;
    partitionOrder += 1
  ) {
    const partitionSize = samples.length >> partitionOrder;
    if (
      partitionSize << partitionOrder !== samples.length ||
      partitionSize <= order
    ) {
      break;
    }
    const partitions: PartitionCoding[] = [];
    let total = 4 + 4;
    let start = 0;
    for (let p = 0; p < 2 ** partitionOrder; p += 1) {
      const end =
        p === 0 ? partitionSize - order : (p + 1) * partitionSize - order;
      const coding = bestPartitionCoding(residual, values, start, end);
      partitions.push(coding);
      total += 4 + coding.bits;
      start = end;
    }
    if (total < bestBits) {
      bestBits = total;
      bestPartitionOrder = partitionOrder;
      bestPartitions = partitions;
    }
  }

  writer.write(0, 1);
  writer.write(8 + order, 6);
  writer.write(0, 1);
  for (let i = 0; i < order; i += 1) {
    writer.write(samples[i] & 0xffffff, SAMPLE_BITS);
  }
  writer.write(0, 2);
  writer.write(bestPartitionOrder, 4);
  let start = 0;
  const partitionSize = samples.length >> bestPartitionOrder;
  bestPartitions.forEach((coding, p) => {
    const end =
      p === 0 ? partitionSize - order : (p + 1) * partitionSize - order;
    if (coding.escape) {
      writer.write(ESCAPE_CODE, 4);
      writer.write(coding.raw, ESCAPE_RAW_BITS);
      for (let i = start; i < end; i += 1) {
        const value = residual[i];
        writer.write(value < 0 ? value + 2 ** coding.raw : value, coding.raw);
      }
    } else {
      writer.write(coding.k, 4);
      const mask = 2 ** coding.k - 1;
      for (let i = start; i < end; i += 1) {
        const value = values[i];
        writer.unary(Math.floor(value / 2 ** coding.k));
        writer.write(value & mask, coding.k);
      }
    }
    start = end;
  });
}

function encodeFrame(
  index: number,
  blockLength: number,
  channels: Int32Array[],
): Uint8Array<ArrayBuffer> {
  const writer = new BitWriter();
  const sizeCode = blockLength === BLOCK_SIZE ? 12 : blockLength <= 256 ? 6 : 7;
  writer.write(0x3ffe, 14);
  writer.write(0, 1);
  writer.write(0, 1);
  writer.write(sizeCode, 4);
  writer.write(0, 4);
  writer.write(channels.length - 1, 4);
  writer.write(SAMPLE_SIZE_CODE, 3);
  writer.write(0, 1);
  writeUtf8Number(writer, index);
  if (sizeCode === 6) {
    writer.write(blockLength - 1, 8);
  } else if (sizeCode === 7) {
    writer.write(blockLength - 1, 16);
  }
  const header = writer.bytes();
  writer.write(crc8(header), 8);
  for (const samples of channels) {
    writeSubframe(writer, samples);
  }
  writer.align();
  const body = writer.bytes();
  const checksum = crc16(body);
  const frame = new Uint8Array(body.length + 2);
  frame.set(body);
  frame[body.length] = checksum >> 8;
  frame[body.length + 1] = checksum & 0xff;
  return frame;
}

function streamInfo(
  sampleRate: number,
  channelCount: number,
  totalFrames: number,
): Uint8Array<ArrayBuffer> {
  const writer = new BitWriter();
  writer.write(BLOCK_SIZE, 16);
  writer.write(BLOCK_SIZE, 16);
  writer.write(0, 24);
  writer.write(0, 24);
  writer.write(sampleRate, 20);
  writer.write(channelCount - 1, 3);
  writer.write(SAMPLE_BITS - 1, 5);
  writer.write(Math.floor(totalFrames / 2 ** 32), 4);
  writer.write(totalFrames % 2 ** 32, 32);
  for (let i = 0; i < 4; i += 1) {
    writer.write(0, 32);
  }
  return writer.bytes();
}

export function encodeFlac(
  channels: Float32Array[],
  sampleRate: number,
  tags?: AudioTrackTags,
): Uint8Array<ArrayBuffer> {
  const channelCount = channels.length;
  if (channelCount < 1 || channelCount > 8) {
    throw new Error('flac supports one to eight channels');
  }
  const totalFrames = channels[0].length;
  const pcm = channels.map(toPcm);
  const frames: Uint8Array[] = [];
  for (
    let start = 0, index = 0;
    start < totalFrames;
    start += BLOCK_SIZE, index += 1
  ) {
    const length = Math.min(BLOCK_SIZE, totalFrames - start);
    const blocks = pcm.map((samples) =>
      samples.subarray(start, start + length),
    );
    frames.push(encodeFrame(index, length, blocks));
  }
  const info = streamInfo(sampleRate, channelCount, totalFrames);
  const vorbisBlock = buildVorbisCommentBlock(tags);
  const streamInfoHeaderByte = vorbisBlock ? 0x00 : 0x80;
  const headerLength = 4 + 4 + STREAM_INFO_BYTES + (vorbisBlock?.length ?? 0);
  const framesLength = frames.reduce((sum, frame) => sum + frame.length, 0);
  const out = new Uint8Array(headerLength + framesLength);
  out.set([
    0x66,
    0x4c,
    0x61,
    0x43,
    streamInfoHeaderByte,
    0x00,
    0x00,
    STREAM_INFO_BYTES,
  ]);
  out.set(info, 8);
  if (vorbisBlock) {
    out.set(vorbisBlock, 8 + STREAM_INFO_BYTES);
  }
  let offset = headerLength;
  for (const frame of frames) {
    out.set(frame, offset);
    offset += frame.length;
  }
  return out;
}
