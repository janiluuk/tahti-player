import { sniffAudioFile } from '../../lib/audioMagic';
import type { FetchMeta } from '../client';
import { getMockSessionUser } from '../mock-session';
import { registerMockUploadedSound } from '../mock-uploads';
import { isForceMock } from '../mode';
import { RequestJsonError } from '../request-json';
import { mockSoundStore } from './studio-mock';
import { requestJson } from './studio-request';

// ── Upload ──────────────────────────────────────────────────────────────────

export async function uploadSoundFile(input: {
  file: File;
  title?: string;
  isPublic?: boolean;
}): Promise<
  { ok: true; itemId: string; meta: FetchMeta } | { ok: false; error: string }
> {
  const filename = input.file.name || 'upload.wav';
  const title = input.title?.trim() || titleFromFilename(filename);
  if ((await sniffAudioFile(input.file)) === 'not-audio') {
    return { ok: false, error: NOT_AUDIO_MESSAGE };
  }
  const isPublic = input.isPublic ?? true;
  if (isForceMock()) {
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
    const put = await fetch(prep.uploadUrl, {
      method: 'PUT',
      body: input.file,
      headers: { 'Content-Type': input.file.type || 'audio/mpeg' },
    });
    if (!put.ok) {
      throw new Error(`Upload PUT failed (${put.status})`);
    }
    const etag =
      put.headers.get('etag') ?? put.headers.get('ETag') ?? '"mock-etag"';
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

export const NOT_AUDIO_MESSAGE =
  'This file is not an audio file. Upload MP3, WAV, FLAC, AAC/M4A, OGG or AIFF.';

/** The API answers 415 `not_audio` when the uploaded bytes are not audio;
 * show its sentence, not the code. */
function uploadErrorMessage(err: unknown): string {
  if (err instanceof RequestJsonError && err.status === 415) {
    const body = err.body as { message?: unknown } | undefined;
    return typeof body?.message === 'string' ? body.message : NOT_AUDIO_MESSAGE;
  }
  return err instanceof Error ? err.message : 'Upload failed';
}

function titleFromFilename(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').trim() || filename;
}
