import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createArtistPost,
  fetchNewsletterSubscriberStats,
  isScheduledPost,
  updateArtistPost,
  uploadArtistPostImage,
} from './posts';

describe('fetchNewsletterSubscriberStats', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the subscriber counts', async () => {
    const stats = {
      total: 3,
      confirmed: 2,
      newLast30Days: 1,
      fanSubscriberCount: 0,
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify(stats), { status: 200 }));
    await expect(fetchNewsletterSubscriberStats()).resolves.toMatchObject({
      data: stats,
    });
    expect(fetchSpy.mock.calls[0]![0]).toBe(
      '/tahti-api/api/me/newsletter/subscribers',
    );
  });

  it('returns no stats when the request fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('{}', { status: 500 }),
    );
    await expect(fetchNewsletterSubscriberStats()).resolves.toMatchObject({
      data: null,
    });
  });
});

const postRow = {
  id: 'post-1',
  title: 'Tour',
  body: 'Dates are up',
  linkUrl: 'https://example.com/tour',
  linkLabel: 'Tickets',
  images: [],
  publishAt: '2030-01-01T18:00:00.000Z',
  createdAt: '2026-10-01T10:00:00.000Z',
};

describe('createArtistPost', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the link label and publish time', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify(postRow), { status: 201 }),
      );
    const input = {
      title: 'Tour',
      body: 'Dates are up',
      linkUrl: 'https://example.com/tour',
      linkLabel: 'Tickets',
      publishAt: '2030-01-01T18:00:00.000Z',
    };
    await expect(createArtistPost(input)).resolves.toMatchObject({
      ok: true,
      data: { id: 'post-1' },
    });
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('/tahti-api/api/me/posts');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual(input);
  });
});

describe('updateArtistPost', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('PATCHes only the fields it is given', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify(postRow), { status: 200 }),
      );
    await expect(
      updateArtistPost('post-1', { body: 'Dates are up', linkLabel: null }),
    ).resolves.toMatchObject({ ok: true, data: { linkLabel: 'Tickets' } });
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('/tahti-api/api/me/posts/post-1');
    expect(init?.method).toBe('PATCH');
    expect(JSON.parse(String(init?.body))).toEqual({
      body: 'Dates are up',
      linkLabel: null,
    });
  });

  it('reports a failed save', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Post not found' }), {
        status: 404,
      }),
    );
    await expect(updateArtistPost('missing', { body: 'x' })).resolves.toEqual(
      expect.objectContaining({ ok: false }),
    );
  });
});

describe('uploadArtistPostImage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const image = () => new File(['x'], 'photo.webp', { type: 'image/webp' });

  it('returns the stored upload key so the original can be kept', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            uploadKey: 'posts/aino/post-1/image-abc.webp',
            uploadUrl: 'https://storage.example/put',
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ ...postRow, images: ['https://cdn/x.webp'] }),
          { status: 200 },
        ),
      );

    await expect(
      uploadArtistPostImage('post-1', image()),
    ).resolves.toMatchObject({
      ok: true,
      key: 'posts/aino/post-1/image-abc.webp',
      data: { images: ['https://cdn/x.webp'] },
    });

    expect(fetchSpy.mock.calls[0]![0]).toBe(
      '/tahti-api/api/me/posts/post-1/images/prepare',
    );
    expect(fetchSpy.mock.calls[1]![0]).toBe('https://storage.example/put');
    const complete = fetchSpy.mock.calls[2]!;
    expect(complete[0]).toBe('/tahti-api/api/me/posts/post-1/images/complete');
    expect(JSON.parse(String(complete[1]?.body))).toEqual({
      uploadKey: 'posts/aino/post-1/image-abc.webp',
    });
  });

  it('refuses a file type the API does not take, without any request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(
      uploadArtistPostImage(
        'post-1',
        new File(['x'], 'photo.gif', { type: 'image/gif' }),
      ),
    ).resolves.toMatchObject({ ok: false });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reports a failed storage upload and never completes the image', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ uploadKey: 'k', uploadUrl: 'https://s.example/p' }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(new Response('<Error/>', { status: 403 }));
    await expect(
      uploadArtistPostImage('post-1', image()),
    ).resolves.toMatchObject({ ok: false });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe('isScheduledPost', () => {
  it('is true only for a publish time still ahead', () => {
    const now = Date.parse('2026-10-03T12:00:00.000Z');
    expect(
      isScheduledPost({ publishAt: '2026-10-04T12:00:00.000Z' }, now),
    ).toBe(true);
    expect(
      isScheduledPost({ publishAt: '2026-10-02T12:00:00.000Z' }, now),
    ).toBe(false);
    expect(isScheduledPost({ publishAt: 'garbage' }, now)).toBe(false);
  });
});

describe('uploadArtistPostImage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the stored key so the picked original can be kept', async () => {
    const calls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if (url.endsWith('/images/prepare')) {
        return new Response(
          JSON.stringify({
            uploadKey: 'posts/aino/post-1/image-abc.webp',
            uploadUrl: 'https://storage.example/put?sig=1',
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('https://storage.example')) {
        return new Response(null, { status: 200 });
      }
      return new Response(
        JSON.stringify({ ...postRow, images: ['https://cdn/x.webp'] }),
        { status: 200 },
      );
    });

    const result = await uploadArtistPostImage(
      'post-1',
      new File(['x'], 'photo.webp', { type: 'image/webp' }),
    );

    expect(result).toMatchObject({
      ok: true,
      key: 'posts/aino/post-1/image-abc.webp',
      data: { images: ['https://cdn/x.webp'] },
    });
    expect(calls).toEqual([
      'POST /tahti-api/api/me/posts/post-1/images/prepare',
      'PUT https://storage.example/put?sig=1',
      'POST /tahti-api/api/me/posts/post-1/images/complete',
    ]);
  });

  it('refuses other file types before any request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await uploadArtistPostImage(
      'post-1',
      new File(['x'], 'clip.gif', { type: 'image/gif' }),
    );
    expect(result.ok).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reports a failed prepare without a key', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('{}', { status: 500 }),
    );
    const result = await uploadArtistPostImage(
      'post-1',
      new File(['x'], 'photo.jpg', { type: 'image/jpeg' }),
    );
    expect(result.ok).toBe(false);
    expect(result).not.toHaveProperty('key');
  });
});
