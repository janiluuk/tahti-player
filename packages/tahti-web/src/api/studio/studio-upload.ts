import { i18n } from '@tahti-player/i18n';

import { sniffAudioFile } from '../../lib/audioMagic';
import { titleFromFilename } from '../../lib/uploadTitle';
import type { FetchMeta } from '../client';
import { getMockSessionUser } from '../lazy-mock/mock-session';
import { registerMockUploadedSound } from '../lazy-mock/mock-uploads';
import { mockSoundStore } from '../lazy-mock/studio__studio-mock';
import { isStudioMock } from '../mode';
import { RequestJsonError } from '../request-json';
import { storageErrorMessage } from '../storage-upload';
import { requestJson } from './studio-request';

export type UploadSoundResult =
  | { ok: true; itemId: string; meta: FetchMeta }
  | { ok: false; error: string; cancelled?: true };

export async function uploadSoundFile(input: {
  file: File;
  title?: string;
  isPublic?: boolean;
  /** Bytes sent so far during the storage PUT. */
  onProgress?: (loaded: number, total: number) => void;
  /** Called once the bytes are stored; from then on leaving the page is safe. */
  onStored?: () => void;
  signal?: AbortSignal;
}): Promise<UploadSoundResult> {
  const filename = input.file.name || 'upload.wav';
  const title = input.title?.trim() || titleFromFilename(filename);
  if ((await sniffAudioFile(input.file)) === 'not-audio') {
    return { ok: false, error: i18n.t('studio:uploadErrors.notAudio') };
  }
  const isPublic = input.isPublic ?? true;
  if (isStudioMock()) {
    const id = `arch-mock-${Date.now()}`;
    const channelSlug = getMockSessionUser()?.username ?? 'demo';
    const mime = input.file.type || 'audio/wav';
    const format = mime.includes('flac')
      ? 'flac'
      : mime.includes('mpeg') || mime.includes('mp3')
        ? 'mp3'
        : mime.includes('ogg')
          ? 'ogg'
          : 'wav';
    if (input.signal?.aborted) {
      return cancelledResult();
    }
    const delayMs =
      typeof window !== 'undefined' &&
      typeof window.__TAHTI_MOCK_UPLOAD_MS === 'number'
        ? window.__TAHTI_MOCK_UPLOAD_MS
        : 0;
    const total = Math.max(1, input.file.size);
    if (delayMs > 0) {
      const steps = 4;
      for (let step = 1; step <= steps; step += 1) {
        if (input.signal?.aborted) {
          return cancelledResult();
        }
        input.onProgress?.(Math.floor((total * step) / steps), total);
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, delayMs / steps);
          const onAbort = () => {
            window.clearTimeout(timer);
            resolve();
          };
          input.signal?.addEventListener('abort', onAbort, { once: true });
        });
      }
      if (input.signal?.aborted) {
        return cancelledResult();
      }
    } else {
      input.onProgress?.(total, total);
    }
    input.onStored?.();
    mockSoundStore.unshift({
      id,
      title,
      status: 'READY',
      durationSec: 180,
      sourceFormat: format,
      sourceSampleRateHz: 44100,
      sourceBitDepth: format === 'mp3' || format === 'ogg' ? null : 16,
      sourceChannels: 2,
      sourceBitrateKbps: format === 'mp3' ? 320 : null,
      isPublic,
      downloadsEnabled: true,
      createdAt: new Date().toISOString(),
    });
    await registerMockUploadedSound({
      id,
      title,
      filename,
      objectUrl: URL.createObjectURL(input.file),
      channelSlug,
      downloadsEnabled: true,
      visibility: isPublic ? 'PUBLIC' : 'PRIVATE',
      mimeType: input.file.type || 'audio/wav',
    });
    return {
      ok: true,
      itemId: id,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const { data: prep } = await requestJson<{
      uploadId: string;
      uploadUrl: string;
      title?: string;
    }>('/api/uploads/prepare', {
      method: 'POST',
      body: JSON.stringify({
        filename: input.file.name,
        contentType: input.file.type || 'audio/mpeg',
        fileSizeBytes: input.file.size,
        title,
      }),
    });
    if (input.signal?.aborted) {
      return cancelledResult();
    }
    const put = await putFile(prep.uploadUrl, input.file, {
      contentType: input.file.type || 'audio/mpeg',
      onProgress: input.onProgress,
      signal: input.signal,
    });
    if (put.status === 'aborted') {
      return cancelledResult();
    }
    if (put.status < 200 || put.status >= 300) {
      return { ok: false, error: storageErrorMessage(put.status) };
    }
    input.onStored?.();
    const etag = put.etag ?? '"mock-etag"';
    const { data: done } = await requestJson<{ itemId: string }>(
      '/api/uploads/complete',
      {
        method: 'POST',
        body: JSON.stringify({
          uploadId: prep.uploadId,
          etag: etag.replace(/"/g, ''),
          title: prep.title || title,
          ...(input.isPublic === undefined
            ? {}
            : {
                metadata: input.isPublic
                  ? { isPublic: true }
                  : { isPublic: false, isFallback: false },
              }),
        }),
      },
    );
    return { ok: true, itemId: done.itemId, meta: { source: 'api' } };
  } catch (err) {
    return { ok: false, error: uploadErrorMessage(err) };
  }
}

export const NOT_AUDIO_MESSAGE = i18n.t('studio:uploadErrors.notAudio');

function cancelledResult(): UploadSoundResult {
  return {
    ok: false,
    error: i18n.t('studio:uploadErrors.cancelled'),
    cancelled: true,
  };
}

/** PUT through XHR rather than `fetch`: browsers report request-body upload
 * progress only for XHR. Network failures resolve as status 0. */
function putFile(
  url: string,
  file: File,
  options: {
    contentType: string;
    onProgress?: (loaded: number, total: number) => void;
    signal?: AbortSignal;
  },
): Promise<{ status: number; etag: string | null } | { status: 'aborted' }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    const settle = (
      value: { status: number; etag: string | null } | { status: 'aborted' },
    ) => {
      options.signal?.removeEventListener('abort', onAbort);
      resolve(value);
    };
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', options.contentType);
    xhr.upload.addEventListener('progress', (event) => {
      options.onProgress?.(
        event.loaded,
        event.lengthComputable ? event.total : file.size,
      );
    });
    xhr.addEventListener('load', () =>
      settle({ status: xhr.status, etag: xhr.getResponseHeader('ETag') }),
    );
    xhr.addEventListener('error', () => settle({ status: 0, etag: null }));
    xhr.addEventListener('timeout', () => settle({ status: 0, etag: null }));
    xhr.addEventListener('abort', () => settle({ status: 'aborted' }));
    options.signal?.addEventListener('abort', onAbort);
    xhr.send(file);
  });
}

/** The API answers 415 `not_audio` when the uploaded bytes are not audio;
 * show its sentence, not the code. Responses without an explanation get a
 * plain sentence instead of the status line. */
function uploadErrorMessage(err: unknown): string {
  if (err instanceof RequestJsonError) {
    if (err.status === 415) {
      const body = err.body as { message?: unknown } | undefined;
      return typeof body?.message === 'string'
        ? body.message
        : i18n.t('studio:uploadErrors.notAudio');
    }
    if (err.status === 401) {
      return i18n.t('studio:uploadErrors.signedOut');
    }
    if (err.status === 413) {
      return i18n.t('web:uploadErrors.tooLarge');
    }
    if (err.status >= 500 || err.body === undefined) {
      return i18n.t('studio:uploadErrors.server');
    }
    return err.message;
  }
  if (err instanceof TypeError) {
    return i18n.t('web:uploadErrors.network');
  }
  return i18n.t('studio:uploadErrors.generic');
}
