import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CLIP_MAX_BYTES,
  encodeClipWav,
  maxRecordingFrames,
  remainingRecordingSeconds,
  startClipRecording,
  WORKLET_URL,
} from './clipRecorder';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const text = (view: DataView, offset: number, length: number) =>
  String.fromCharCode(
    ...Array.from({ length }, (_, i) => view.getUint8(offset + i)),
  );

async function readWav(source: ArrayBuffer | Blob) {
  const bytes =
    source instanceof ArrayBuffer
      ? source
      : await new Promise<ArrayBuffer>((resolve, reject) => {
          // jsdom's File has no arrayBuffer(); FileReader reads it.
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(source);
        });
  const view = new DataView(bytes);
  const dataBytes = view.getUint32(54, true);
  return {
    view,
    riff: text(view, 0, 4),
    riffSize: view.getUint32(4, true),
    wave: text(view, 8, 4),
    fmt: text(view, 12, 4),
    fmtSize: view.getUint32(16, true),
    format: view.getUint16(20, true),
    channels: view.getUint16(22, true),
    sampleRate: view.getUint32(24, true),
    byteRate: view.getUint32(28, true),
    blockAlign: view.getUint16(32, true),
    bits: view.getUint16(34, true),
    fact: text(view, 38, 4),
    frames: view.getUint32(46, true),
    data: text(view, 50, 4),
    dataBytes,
    samples: Array.from({ length: dataBytes / 4 }, (_, i) =>
      view.getFloat32(58 + i * 4, true),
    ),
  };
}

describe('clip WAV encoding and limits', () => {
  it('writes a valid mono 32-bit float WAV with the samples in order', async () => {
    const wav = await readWav(
      encodeClipWav(
        [new Float32Array([0.5, -0.25]), new Float32Array([1, -1, 0.125])],
        44100,
      ),
    );
    expect(wav).toMatchObject({
      riff: 'RIFF',
      riffSize: 58 + 5 * 4 - 8,
      wave: 'WAVE',
      fmt: 'fmt ',
      fmtSize: 18,
      format: 3,
      channels: 1,
      sampleRate: 44100,
      byteRate: 44100 * 4,
      blockAlign: 4,
      bits: 32,
      fact: 'fact',
      frames: 5,
      data: 'data',
      dataBytes: 20,
    });
    expect(wav.view.byteLength).toBe(58 + 20);
    expect(wav.samples).toEqual([0.5, -0.25, 1, -1, 0.125]);
  });

  it('stops at 10 minutes or 50 MB, whichever comes first', () => {
    expect(maxRecordingFrames(16000)).toBe(600 * 16000);
    const at48k = maxRecordingFrames(48000);
    expect(58 + at48k * 4).toBeLessThanOrEqual(CLIP_MAX_BYTES);
    expect(58 + (at48k + 1) * 4).toBeGreaterThan(CLIP_MAX_BYTES);
    expect(remainingRecordingSeconds(0, 16000)).toBe(600);
    expect(remainingRecordingSeconds(16000 * 30, 16000)).toBe(570);
    expect(remainingRecordingSeconds(0, 48000)).toBe(273);
    expect(remainingRecordingSeconds(at48k + 10, 48000)).toBe(0);
  });
});

type FakeNode = {
  port: {
    onmessage: ((event: { data: Float32Array | string }) => void) | null;
    postMessage: (message: string) => void;
  };
  connect: () => void;
};

function fakeAudio({
  sampleRate = 8000,
  answersStop = true,
}: { sampleRate?: number; answersStop?: boolean } = {}) {
  const track = { stop: vi.fn(), onended: null as null | (() => void) };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const getUserMedia = vi.fn(async () => stream);
  const nodes: FakeNode[] = [];
  const contexts: { close: ReturnType<typeof vi.fn>; state: string }[] = [];
  const addModule = vi.fn(async () => undefined);
  class FakeAudioContext {
    sampleRate = sampleRate;
    state = 'running';
    destination = {};
    audioWorklet = { addModule };
    close = vi.fn(async () => {
      this.state = 'closed';
    });
    constructor() {
      contexts.push(this);
    }
    createMediaStreamSource() {
      return { connect: vi.fn() };
    }
    async resume() {
      return undefined;
    }
  }
  class FakeWorkletNode implements FakeNode {
    port: FakeNode['port'] = {
      onmessage: null,
      postMessage: (message) => {
        if (message === 'stop' && answersStop) {
          queueMicrotask(() => this.port.onmessage?.({ data: 'stopped' }));
        }
      },
    };
    connect = vi.fn();
    constructor() {
      nodes.push(this);
    }
  }
  vi.stubGlobal('navigator', {
    mediaDevices: { getUserMedia, enumerateDevices: async () => [] },
  });
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('AudioWorkletNode', FakeWorkletNode);
  const send = (samples: number[]) =>
    nodes[0]!.port.onmessage?.({ data: new Float32Array(samples) });
  return { track, getUserMedia, addModule, contexts, send };
}

describe('startClipRecording', () => {
  it('records the worklet chunks into a WAV take and releases the microphone', async () => {
    const audio = fakeAudio();
    const onProgress = vi.fn();
    const session = await startClipRecording({
      deviceId: 'usb-mic',
      onProgress,
    });
    expect(audio.getUserMedia).toHaveBeenCalledWith({
      audio: expect.objectContaining({
        deviceId: { exact: 'usb-mic' },
        echoCancellation: false,
      }),
    });
    expect(audio.addModule).toHaveBeenCalledWith(WORKLET_URL);
    audio.send([0.25, -0.5]);
    audio.send([0.75]);
    expect(onProgress).toHaveBeenLastCalledWith({
      seconds: 3 / 8000,
      remainingSeconds: 599,
      level: 0.75,
    });
    expect(audio.track.stop).not.toHaveBeenCalled();

    const file = await session.stop();
    expect(audio.track.stop).toHaveBeenCalledOnce();
    expect(audio.contexts[0]!.close).toHaveBeenCalledOnce();
    expect(file).toBeInstanceOf(File);
    expect(file!.type).toBe('audio/wav');
    const wav = await readWav(file!);
    expect([wav.riff, wav.wave, wav.format, wav.sampleRate]).toEqual([
      'RIFF',
      'WAVE',
      3,
      8000,
    ]);
    expect(wav.samples).toEqual([0.25, -0.5, 0.75]);
  });

  it('offers no take for silence but still releases the microphone', async () => {
    const audio = fakeAudio();
    const session = await startClipRecording({});
    audio.send([0, 0, 0]);
    await expect(session.stop()).resolves.toBeNull();
    expect(audio.track.stop).toHaveBeenCalledOnce();
  });

  it('cancel releases the microphone and drops the take', async () => {
    const audio = fakeAudio();
    const session = await startClipRecording({});
    audio.send([0.5]);
    session.cancel();
    session.cancel();
    expect(audio.track.stop).toHaveBeenCalledOnce();
    expect(audio.contexts[0]!.close).toHaveBeenCalledOnce();
  });

  it('cuts the take at the limit and says so once', async () => {
    const audio = fakeAudio({ sampleRate: 1 });
    const onLimit = vi.fn();
    const session = await startClipRecording({ onLimit });
    audio.send(Array.from({ length: 590 }, () => 0.5));
    audio.send(Array.from({ length: 20 }, () => 0.5));
    audio.send([0.5]);
    expect(onLimit).toHaveBeenCalledOnce();
    const wav = await readWav((await session.stop())!);
    expect(wav.frames).toBe(600);
  });

  it('releases a microphone that opens after the caller gave up', async () => {
    const audio = fakeAudio();
    const controller = new AbortController();
    let open!: (stream: MediaStream) => void;
    audio.getUserMedia.mockImplementationOnce(
      () =>
        new Promise<MediaStream>((resolve) => {
          open = resolve;
        }),
    );
    const started = startClipRecording({ signal: controller.signal });
    controller.abort();
    open({ getTracks: () => [audio.track] } as unknown as MediaStream);
    await expect(started).rejects.toMatchObject({ code: 'aborted' });
    expect(audio.track.stop).toHaveBeenCalledOnce();
    expect(audio.contexts).toHaveLength(0);
  });

  it('gives up on a worklet that never finishes and still releases the microphone', async () => {
    vi.useFakeTimers();
    const audio = fakeAudio({ answersStop: false });
    const session = await startClipRecording({});
    audio.send([0.5]);
    const stopped = session.stop();
    const outcome = expect(stopped).rejects.toMatchObject({ code: 'timeout' });
    await vi.advanceTimersByTimeAsync(3000);
    await outcome;
    expect(audio.track.stop).toHaveBeenCalledOnce();
  });

  it('refuses browsers without AudioWorklet before asking for the microphone', async () => {
    const audio = fakeAudio();
    vi.stubGlobal('AudioWorkletNode', undefined);
    await expect(startClipRecording({})).rejects.toMatchObject({
      code: 'unsupported',
    });
    expect(audio.getUserMedia).not.toHaveBeenCalled();
  });
});
