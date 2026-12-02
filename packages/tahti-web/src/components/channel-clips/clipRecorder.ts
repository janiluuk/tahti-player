/** The clip upload limits (`PrepareAnnouncementUploadSchema` and `durationSec` in `@tahti/shared`). */
export const CLIP_MAX_SECONDS = 600;
export const CLIP_MAX_BYTES = 50 * 1024 * 1024;

/** Mono 32-bit float WAV: RIFF header, an 18-byte fmt chunk, `fact` and the data header. */
const WAV_HEADER_BYTES = 58;
const BYTES_PER_FRAME = 4;
/** Peaks below this count as silence: no take is offered. */
const SILENCE_PEAK = 0.0001;
/** How long `stop` waits for the worklet to hand over its last samples. */
const STOP_TIMEOUT_MS = 3000;

export const WORKLET_URL = '/audio/clip-recorder.js';
const WORKLET_NAME = 'clip-recorder';

/** The most sample frames one take may hold at `sampleRate`. */
export function maxRecordingFrames(sampleRate: number): number {
  return Math.min(
    CLIP_MAX_SECONDS * sampleRate,
    Math.floor((CLIP_MAX_BYTES - WAV_HEADER_BYTES) / BYTES_PER_FRAME),
  );
}

/** Whole seconds left before a take of `frames` reaches a limit. */
export function remainingRecordingSeconds(
  frames: number,
  sampleRate: number,
): number {
  return Math.max(
    0,
    Math.floor((maxRecordingFrames(sampleRate) - frames) / sampleRate),
  );
}

/**
 * Lossless mono WAV (32-bit float) of the captured chunks, in order. Same
 * layout as `encodeWav(buffer, { float32: true })` in audio-editor (18-byte
 * fmt chunk plus `fact`), built from the chunks without an AudioBuffer.
 */
export function encodeClipWav(
  chunks: Float32Array[],
  sampleRate: number,
): ArrayBuffer {
  const frames = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const dataBytes = frames * BYTES_PER_FRAME;
  const bytes = new ArrayBuffer(WAV_HEADER_BYTES + dataBytes);
  const view = new DataView(bytes);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };
  text(0, 'RIFF');
  view.setUint32(4, WAV_HEADER_BYTES - 8 + dataBytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 18, true);
  view.setUint16(20, 3, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * BYTES_PER_FRAME, true);
  view.setUint16(32, BYTES_PER_FRAME, true);
  view.setUint16(34, 32, true);
  view.setUint16(36, 0, true);
  text(38, 'fact');
  view.setUint32(42, 4, true);
  view.setUint32(46, frames, true);
  text(50, 'data');
  view.setUint32(54, dataBytes, true);
  let offset = WAV_HEADER_BYTES;
  for (const chunk of chunks) {
    for (const sample of chunk) {
      view.setFloat32(offset, sample, true);
      offset += BYTES_PER_FRAME;
    }
  }
  return bytes;
}

export type ClipRecorderErrorCode = 'unsupported' | 'aborted' | 'timeout';

export class ClipRecorderError extends Error {
  constructor(readonly code: ClipRecorderErrorCode) {
    super(code);
    this.name = 'ClipRecorderError';
  }
}

export type ClipRecordingProgress = {
  seconds: number;
  remainingSeconds: number;
  /** Peak of the latest chunk, 0-1 (more when the input clips). */
  level: number;
};

export type ClipRecording = {
  sampleRate: number;
  /**
   * Stops capture and resolves with the take as a WAV file, or null when
   * nothing audible was captured. The microphone is released either way.
   */
  stop: () => Promise<File | null>;
  /** Releases the microphone and drops the take. */
  cancel: () => void;
};

/**
 * Opens the microphone and records PCM through an AudioWorklet until `stop`,
 * `cancel` or the take reaches a limit (`onLimit`; call `stop` then). The
 * input is not routed to the speakers. Aborting `signal` while the
 * microphone is opening releases it and rejects with code `aborted`.
 */
export async function startClipRecording({
  deviceId,
  signal,
  onProgress,
  onLimit,
  onEnded,
}: {
  /** A `MediaDeviceInfo.deviceId`; omit for the default input. */
  deviceId?: string;
  signal?: AbortSignal;
  onProgress?: (progress: ClipRecordingProgress) => void;
  onLimit?: () => void;
  /** The input went away (unplugged, permission revoked). */
  onEnded?: () => void;
}): Promise<ClipRecording> {
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioWorkletNode) {
    throw new ClipRecorderError('unsupported');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
  const tracks = stream.getTracks();
  let context: AudioContext | null = null;
  let released = false;
  const release = () => {
    if (released) {
      return;
    }
    released = true;
    tracks.forEach((track) => track.stop());
    if (context && context.state !== 'closed') {
      void context.close();
    }
  };
  const checkAborted = () => {
    if (signal?.aborted) {
      release();
      throw new ClipRecorderError('aborted');
    }
  };
  try {
    checkAborted();
    context = new AudioContext();
    const ctx = context;
    await ctx.audioWorklet.addModule(WORKLET_URL);
    checkAborted();
    const node = new AudioWorkletNode(ctx, WORKLET_NAME);
    ctx.createMediaStreamSource(stream).connect(node);
    // The worklet outputs silence; connecting it keeps it processing.
    node.connect(ctx.destination);

    const limit = maxRecordingFrames(ctx.sampleRate);
    const chunks: Float32Array[] = [];
    let frames = 0;
    let peak = 0;
    let limitReached = false;
    let finished: ((stopped: boolean) => void) | null = null;

    node.port.onmessage = (event: MessageEvent<Float32Array | string>) => {
      if (event.data === 'stopped') {
        finished?.(true);
        return;
      }
      if (typeof event.data === 'string' || released) {
        return;
      }
      const chunk = event.data.slice(0, Math.max(0, limit - frames));
      if (chunk.length) {
        chunks.push(chunk);
        frames += chunk.length;
        let chunkPeak = 0;
        for (const sample of chunk) {
          chunkPeak = Math.max(chunkPeak, Math.abs(sample));
        }
        peak = Math.max(peak, chunkPeak);
        onProgress?.({
          seconds: frames / ctx.sampleRate,
          remainingSeconds: remainingRecordingSeconds(frames, ctx.sampleRate),
          level: chunkPeak,
        });
      }
      if (frames >= limit && !limitReached) {
        limitReached = true;
        onLimit?.();
      }
    };
    tracks.forEach((track) => {
      track.onended = () => onEnded?.();
    });
    await ctx.resume();
    checkAborted();

    let stopping: Promise<File | null> | null = null;
    return {
      sampleRate: ctx.sampleRate,
      cancel: release,
      stop: () => {
        stopping ??= new Promise<boolean>((resolve) => {
          const timer = setTimeout(() => resolve(false), STOP_TIMEOUT_MS);
          finished = (stopped) => {
            clearTimeout(timer);
            resolve(stopped);
          };
          node.port.postMessage('stop');
        }).then((stopped) => {
          release();
          if (!stopped) {
            throw new ClipRecorderError('timeout');
          }
          if (!frames || peak <= SILENCE_PEAK) {
            return null;
          }
          return new File(
            [encodeClipWav(chunks, ctx.sampleRate)],
            'Voice clip.wav',
            { type: 'audio/wav' },
          );
        });
        return stopping;
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
