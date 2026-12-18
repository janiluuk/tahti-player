import { adtsFrame } from './adtsFrame';
import type { ConversionTarget } from './audioConversion';
import { buildId3v2Tag, type AudioTrackTags } from './audioTags';
import { encodeFlac } from './flacEncoder';

const MP3_KBPS = 320;
const MP3_BLOCK = 1152;
const AAC_BITRATE = 256_000;
const AAC_BLOCK = 1024;
const DOWNLOAD_REVOKE_MS = 60_000;

export type ConversionFailure =
  'channels' | 'aac-unavailable' | 'decode' | 'download' | 'encoder';

export class ConversionError extends Error {
  readonly reason: ConversionFailure;

  constructor(reason: ConversionFailure) {
    super(reason);
    this.reason = reason;
  }
}

export async function decodeAudio(bytes: ArrayBuffer): Promise<AudioBuffer> {
  const context = new AudioContext();
  try {
    return await context.decodeAudioData(bytes);
  } catch {
    throw new ConversionError('decode');
  } finally {
    void context.close();
  }
}

export function conversionFailureOf(error: unknown): ConversionFailure {
  return error instanceof ConversionError ? error.reason : 'encoder';
}

export async function isAacEncodingAvailable(): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined') {
    return false;
  }
  try {
    const result = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate: 44_100,
      numberOfChannels: 2,
      bitrate: AAC_BITRATE,
    });
    return result.supported === true;
  } catch {
    return false;
  }
}

export function encodeBuffer(
  buffer: AudioBuffer,
  target: ConversionTarget,
  tags?: AudioTrackTags,
): Promise<Blob> {
  if (target === 'mp3') {
    return encodeMp3(buffer, tags);
  }
  if (target === 'flac') {
    return encodeFlacTrack(buffer, tags);
  }
  return encodeAac(buffer);
}

export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_REVOKE_MS);
}

function clampUnit(sample: number): number {
  return Math.max(-1, Math.min(1, sample));
}

function toInt16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    out[i] = Math.round(clampUnit(samples[i]) * 32767);
  }
  return out;
}

async function encodeMp3(
  buffer: AudioBuffer,
  tags?: AudioTrackTags,
): Promise<Blob> {
  if (buffer.numberOfChannels > 2) {
    throw new ConversionError('channels');
  }
  const { Mp3Encoder } = await import('@breezystack/lamejs');
  const channels = buffer.numberOfChannels;
  const encoder = new Mp3Encoder(channels, buffer.sampleRate, MP3_KBPS);
  const left = toInt16(buffer.getChannelData(0));
  const right = channels > 1 ? toInt16(buffer.getChannelData(1)) : null;
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const id3 = buildId3v2Tag(tags);
  if (id3) {
    parts.push(id3);
  }
  for (let start = 0; start < left.length; start += MP3_BLOCK) {
    const leftBlock = left.subarray(start, start + MP3_BLOCK);
    const chunk = right
      ? encoder.encodeBuffer(
          leftBlock,
          right.subarray(start, start + MP3_BLOCK),
        )
      : encoder.encodeBuffer(leftBlock);
    if (chunk.length > 0) {
      parts.push(Uint8Array.from(chunk));
    }
  }
  const tail = encoder.flush();
  if (tail.length > 0) {
    parts.push(Uint8Array.from(tail));
  }
  return new Blob(parts, { type: 'audio/mpeg' });
}

async function encodeFlacTrack(
  buffer: AudioBuffer,
  tags?: AudioTrackTags,
): Promise<Blob> {
  const channels = buffer.numberOfChannels;
  if (channels > 8) {
    throw new ConversionError('channels');
  }
  const planar = Array.from({ length: channels }, (_, ch) =>
    buffer.getChannelData(ch),
  );
  return new Blob([encodeFlac(planar, buffer.sampleRate, tags)], {
    type: 'audio/flac',
  });
}

async function encodeAac(buffer: AudioBuffer): Promise<Blob> {
  const channels = buffer.numberOfChannels;
  if (channels > 2) {
    throw new ConversionError('channels');
  }
  if (!(await isAacEncodingAvailable())) {
    throw new ConversionError('aac-unavailable');
  }
  const config: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    sampleRate: buffer.sampleRate,
    numberOfChannels: channels,
    bitrate: AAC_BITRATE,
  };
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const failures: unknown[] = [];
  const encoder = new AudioEncoder({
    output: (chunk) => {
      const payload = new Uint8Array(chunk.byteLength);
      chunk.copyTo(payload);
      const frame = adtsFrame(payload, buffer.sampleRate, channels);
      if (frame) {
        parts.push(frame);
      } else {
        failures.push(new ConversionError('aac-unavailable'));
      }
    },
    error: (error) => {
      failures.push(error);
    },
  });
  try {
    encoder.configure(config);
    const channelData = Array.from({ length: channels }, (_, ch) =>
      buffer.getChannelData(ch),
    );
    for (let start = 0; start < buffer.length; start += AAC_BLOCK) {
      const frames = Math.min(AAC_BLOCK, buffer.length - start);
      const data = new Float32Array(frames * channels);
      channelData.forEach((source, ch) => {
        data.set(source.subarray(start, start + frames), ch * frames);
      });
      const audio = new AudioData({
        format: 'f32-planar',
        sampleRate: buffer.sampleRate,
        numberOfFrames: frames,
        numberOfChannels: channels,
        timestamp: Math.round((start * 1_000_000) / buffer.sampleRate),
        data,
      });
      encoder.encode(audio);
      audio.close();
    }
    await encoder.flush();
  } finally {
    if (encoder.state !== 'closed') {
      encoder.close();
    }
  }
  if (failures.length > 0) {
    const [first] = failures;
    throw first instanceof ConversionError
      ? first
      : new ConversionError('encoder');
  }
  return new Blob(parts, { type: 'audio/aac' });
}
