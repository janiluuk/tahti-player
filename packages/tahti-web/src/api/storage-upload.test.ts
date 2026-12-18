import { afterEach, describe, expect, it, vi } from 'vitest';

import { uploadStashFile } from './sources/stash';
import { putToStorage, StorageUploadError } from './storage-upload';

vi.mock('./mode', () => ({
  isForceMock: () => false,
  isStudioMock: () => false,
}));

describe('putToStorage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends the body with its content type', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    const blob = new Blob(['x'], { type: 'image/png' });

    await putToStorage('https://s3.example/put', blob, 'image/png');

    expect(fetchSpy).toHaveBeenCalledWith('https://s3.example/put', {
      method: 'PUT',
      body: blob,
      headers: { 'Content-Type': 'image/png' },
    });
  });

  it.each([
    [403, 'The upload link expired before the file was sent. Try again.'],
    [413, 'This file is too large to upload.'],
    [500, 'The file could not be stored. Try again in a moment.'],
  ])('turns storage status %i into a sentence', async (status, message) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<Error><Code>AccessDenied</Code></Error>', { status }),
    );

    const failure = putToStorage('u', new Blob(['x']), 'image/png');

    await expect(failure).rejects.toBeInstanceOf(StorageUploadError);
    await expect(failure).rejects.toThrow(message);
  });

  it('reports a dropped connection as a network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch'),
    );

    await expect(
      putToStorage('u', new Blob(['x']), 'image/png'),
    ).rejects.toMatchObject({
      status: 0,
      message:
        'The upload was interrupted. Check your connection and try again.',
    });
  });
});

describe('uploadStashFile', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the plain storage sentence, not the status code', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).startsWith('https://s3.example/')
        ? new Response(null, { status: 403 })
        : new Response(
            JSON.stringify({
              objectKey: 'k',
              uploadUrl: 'https://s3.example/put',
            }),
            { status: 200 },
          ),
    );

    const result = await uploadStashFile(new File(['a'], 'a.wav'));

    expect(result).toEqual({
      ok: false,
      error: 'The upload link expired before the file was sent. Try again.',
    });
  });
});
