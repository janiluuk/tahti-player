import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NOT_AUDIO_MESSAGE, uploadSoundFile } from './studio-upload';

type PutOutcome =
  | { status: number; etag?: string; progress?: [number, number][] }
  | 'network-error'
  | 'hang';

class FakeXhr {
  static outcome: PutOutcome = { status: 200, etag: '"e1"' };
  static last: FakeXhr | null = null;
  status = 0;
  method = '';
  url = '';
  body: unknown = null;
  headers: Record<string, string> = {};
  private etag: string | null = null;
  private listeners: Record<string, (() => void)[]> = {};
  private uploadListeners: Record<string, ((event: unknown) => void)[]> = {};
  upload = {
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      (this.uploadListeners[type] ??= []).push(fn);
    },
  };

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  addEventListener(type: string, fn: () => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  getResponseHeader(name: string) {
    return name.toLowerCase() === 'etag' ? this.etag : null;
  }
  abort() {
    this.emit('abort');
  }
  send(body: unknown) {
    this.body = body;
    FakeXhr.last = this;
    const outcome = FakeXhr.outcome;
    queueMicrotask(() => {
      if (outcome === 'hang') {
        return;
      }
      if (outcome === 'network-error') {
        this.emit('error');
        return;
      }
      for (const [loaded, total] of outcome.progress ?? []) {
        for (const fn of this.uploadListeners.progress ?? []) {
          fn({ loaded, total, lengthComputable: true });
        }
      }
      this.status = outcome.status;
      this.etag = outcome.etag ?? null;
      this.emit('load');
    });
  }
  private emit(type: string) {
    for (const fn of this.listeners[type] ?? []) {
      fn();
    }
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const bodyOf = (call: unknown[]) =>
  JSON.parse(String((call[1] as RequestInit).body)) as Record<string, unknown>;

describe('uploadSoundFile', () => {
  beforeEach(() => {
    FakeXhr.outcome = { status: 200, etag: '"e1"' };
    FakeXhr.last = null;
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('names an untitled upload after its file on prepare and complete', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json({
          uploadId: 'raw/me/abc.wav',
          uploadUrl: 'https://s3.example/put',
          title: 'Night Drive final',
        }),
      )
      .mockResolvedValueOnce(json({ itemId: 's1' }, 201));

    const result = await uploadSoundFile({
      file: new File(['RIFF\0\0\0\0WAVE'], 'Night_Drive_final.wav', {
        type: 'audio/wav',
      }),
    });

    expect(result).toMatchObject({ ok: true, itemId: 's1' });
    expect(bodyOf(fetchSpy.mock.calls[0]!).title).toBe('Night Drive final');
    expect(bodyOf(fetchSpy.mock.calls[1]!)).toMatchObject({
      title: 'Night Drive final',
      etag: 'e1',
    });
    expect(FakeXhr.last).toMatchObject({
      method: 'PUT',
      url: 'https://s3.example/put',
      headers: { 'Content-Type': 'audio/wav' },
    });
  });

  it('sends no visibility metadata unless asked, so the API default applies', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json({ uploadId: 'raw/me/a.wav', uploadUrl: 'https://s3.example/put' }),
      )
      .mockResolvedValueOnce(json({ itemId: 's1' }, 201));
    await uploadSoundFile({
      file: new File(['RIFF'], 'a.wav', { type: 'audio/wav' }),
    });
    expect(bodyOf(fetchSpy.mock.calls[1]!).metadata).toBeUndefined();
  });

  it('uploads a private track out of the public pages and the rotation', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json({ uploadId: 'raw/me/a.wav', uploadUrl: 'https://s3.example/put' }),
      )
      .mockResolvedValueOnce(json({ itemId: 's1' }, 201));
    await uploadSoundFile({
      file: new File(['RIFF'], 'a.wav', { type: 'audio/wav' }),
      isPublic: false,
    });
    expect(bodyOf(fetchSpy.mock.calls[1]!).metadata).toEqual({
      isPublic: false,
      isFallback: false,
    });
  });

  it('shows the API validation message instead of "Validation error"', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      json(
        {
          error: 'Validation error',
          issues: [{ path: ['contentType'], message: 'Invalid' }],
        },
        400,
      ),
    );

    const result = await uploadSoundFile({
      file: new File(['x'], 'clip.mp4', { type: 'video/mp4' }),
    });

    expect(result).toEqual({ ok: false, error: 'contentType: Invalid' });
  });

  it('says a file is not audio when the API refuses it, not "not_audio"', async () => {
    const respond = (complete: unknown) =>
      vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          json({
            uploadId: 'raw/me/x.mp3',
            uploadUrl: 'https://s3.example/put',
          }),
        )
        .mockResolvedValueOnce(json(complete, 415));
    const file = new File(['not a sound'], 'song.mp3', { type: 'audio/mpeg' });

    respond({ error: 'not_audio', message: 'This file is not an audio file.' });
    expect(await uploadSoundFile({ file })).toEqual({
      ok: false,
      error: 'This file is not an audio file.',
    });

    vi.restoreAllMocks();
    respond({ error: 'not_audio' });
    expect(await uploadSoundFile({ file })).toEqual({
      ok: false,
      error: NOT_AUDIO_MESSAGE,
    });
  });

  it('refuses a file that is plainly not audio before uploading it', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const file = new File(['%PDF-1.7'], 'song.mp3', { type: 'audio/mpeg' });

    expect(await uploadSoundFile({ file })).toEqual({
      ok: false,
      error: NOT_AUDIO_MESSAGE,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  const prepared = () =>
    vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        json({ uploadId: 'raw/me/a.wav', uploadUrl: 'https://s3.example/put' }),
      )
      .mockResolvedValueOnce(json({ itemId: 's1' }, 201));
  const wav = () =>
    new File(['RIFF\0\0\0\0WAVE'], 'a.wav', { type: 'audio/wav' });

  it('reports upload progress and when the file is stored', async () => {
    prepared();
    FakeXhr.outcome = {
      status: 200,
      progress: [
        [5, 10],
        [10, 10],
      ],
    };
    const onProgress = vi.fn();
    const onStored = vi.fn();
    const result = await uploadSoundFile({ file: wav(), onProgress, onStored });
    expect(result.ok).toBe(true);
    expect(onProgress.mock.calls).toEqual([
      [5, 10],
      [10, 10],
    ]);
    expect(onStored).toHaveBeenCalledTimes(1);
  });

  it('stops when cancelled and never completes the upload', async () => {
    const fetchSpy = prepared();
    FakeXhr.outcome = 'hang';
    const controller = new AbortController();
    const pending = uploadSoundFile({ file: wav(), signal: controller.signal });
    await vi.waitFor(() => expect(FakeXhr.last).not.toBeNull());
    controller.abort();
    expect(await pending).toEqual({
      ok: false,
      error: 'Upload cancelled.',
      cancelled: true,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it.each([
    [403, 'The upload link expired before the file was sent. Try again.'],
    [413, 'This file is too large to upload.'],
    [503, 'The file could not be stored. Try again in a moment.'],
  ])(
    'explains a refused storage upload (%i) in plain words',
    async (status, error) => {
      prepared();
      FakeXhr.outcome = { status };
      expect(await uploadSoundFile({ file: wav() })).toEqual({
        ok: false,
        error,
      });
    },
  );

  it('says the connection dropped when the storage upload fails', async () => {
    prepared();
    FakeXhr.outcome = 'network-error';
    expect(await uploadSoundFile({ file: wav() })).toEqual({
      ok: false,
      error: 'The upload was interrupted. Check your connection and try again.',
    });
  });

  it('does not show a bare status line when the API gives no reason', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Bad gateway', { status: 502 }),
    );
    expect(await uploadSoundFile({ file: wav() })).toEqual({
      ok: false,
      error:
        'Tahti could not take the upload right now. Try again in a moment.',
    });
  });
});
