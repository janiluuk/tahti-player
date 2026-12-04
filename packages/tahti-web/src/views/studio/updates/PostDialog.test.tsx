// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ArtistPost } from '../../../api/studio-extras';
import { confirmImageCrop } from '../../../test/imageCropMock';
import { PostDialog } from './PostDialog';

const createArtistPost = vi.fn();
const updateArtistPost = vi.fn();
const uploadArtistPostImage = vi.fn();

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../../../test/imageCropMock'))
    .MockImageCropDialog,
}));

const originals = vi.hoisted(() => ({
  fetchImageOriginal: vi.fn(),
  saveImageOriginal: vi.fn(),
  linkImageOriginal: vi.fn(),
}));
vi.mock('../../../api/image-originals', () => originals);

const fileFromUrl = vi.hoisted(() => vi.fn());
vi.mock('../../../lib/imageSlots', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/imageSlots')>()),
  imageFileFromUrl: fileFromUrl,
}));

vi.mock('../../../api/studio-extras', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../api/studio-extras')>();
  return {
    ...actual,
    createArtistPost: (...args: unknown[]) => createArtistPost(...args),
    updateArtistPost: (...args: unknown[]) => updateArtistPost(...args),
    uploadArtistPostImage: (...args: unknown[]) =>
      uploadArtistPostImage(...args),
  };
});

const basePost: ArtistPost = {
  id: 'post-1',
  title: 'Tour',
  body: 'Dates are up',
  linkUrl: 'https://example.com/tour',
  linkLabel: 'Tickets',
  images: [],
  publishAt: '2020-01-01T10:00:00.000Z',
  createdAt: '2020-01-01T10:00:00.000Z',
};

let container: HTMLDivElement;
let root: Root;
const onSaved = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
  originals.fetchImageOriginal.mockResolvedValue(null);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.clearAllMocks();
});

async function renderDialog(post?: ArtistPost) {
  await act(async () => {
    root.render(
      <PostDialog
        post={post}
        onClose={onClose}
        onSaved={onSaved}
        onImageClick={() => undefined}
      />,
    );
  });
}

async function change(label: string, value: string) {
  await act(async () => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  });
}

describe('PostDialog - new post', () => {
  it('schedules a post with a link label, sending the local time as ISO', async () => {
    const at = new Date(2099, 4, 4, 18, 30).toISOString();
    createArtistPost.mockResolvedValue({
      ok: true,
      data: { ...basePost, publishAt: at },
    });
    await renderDialog();

    await change('Body', 'Tour dates');
    await change('Link (optional)', 'https://example.com/tour');
    await change('Link label (optional)', 'Get tickets');
    await change('Publish at (optional)', '2099-05-04T18:30');

    const submit = screen.getByRole('button', { name: 'Schedule' });
    await act(async () => fireEvent.click(submit));

    expect(createArtistPost).toHaveBeenCalledWith({
      title: undefined,
      body: 'Tour dates',
      linkUrl: 'https://example.com/tour',
      linkLabel: 'Get tickets',
      publishAt: at,
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it('publishes now when no time is set', async () => {
    createArtistPost.mockResolvedValue({ ok: true, data: basePost });
    await renderDialog();

    await change('Body', 'Hello');
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Publish' })),
    );

    expect(createArtistPost).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Hello', publishAt: undefined }),
    );
  });

  it('keeps the picked original and its crop for the uploaded image', async () => {
    createArtistPost.mockResolvedValue({ ok: true, data: basePost });
    uploadArtistPostImage.mockResolvedValue({
      ok: true,
      data: basePost,
      key: 'posts/aino/post-1/image-abc.webp',
    });
    originals.saveImageOriginal.mockResolvedValue(null);
    await renderDialog();

    await change('Body', 'With a photo');
    const picked = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(
        document.querySelector('input[type="file"]') as HTMLInputElement,
        { target: { files: [picked] } },
      );
    });
    await confirmImageCrop();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Publish' })),
    );

    expect(uploadArtistPostImage).toHaveBeenCalledWith(
      'post-1',
      expect.any(File),
    );
    expect(originals.saveImageOriginal).toHaveBeenCalledWith(
      'posts/aino/post-1/image-abc.webp',
      picked,
      { x: 10, y: 20, width: 300, height: 300 },
    );
  });

  it('does not keep an original when the image upload is mocked without a key', async () => {
    createArtistPost.mockResolvedValue({ ok: true, data: basePost });
    uploadArtistPostImage.mockResolvedValue({
      ok: true,
      data: basePost,
      key: null,
    });
    await renderDialog();

    await change('Body', 'With a photo');
    await act(async () => {
      fireEvent.change(
        document.querySelector('input[type="file"]') as HTMLInputElement,
        {
          target: {
            files: [new File(['x'], 'photo.jpg', { type: 'image/jpeg' })],
          },
        },
      );
    });
    await confirmImageCrop();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Publish' })),
    );

    expect(uploadArtistPostImage).toHaveBeenCalled();
    expect(originals.saveImageOriginal).not.toHaveBeenCalled();
  });

  it('sends a News category, and leaves the default Story out', async () => {
    createArtistPost.mockResolvedValue({ ok: true, data: basePost });
    await renderDialog();

    await change('Body', 'Big news');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Type/ }));
    });
    await act(async () => {
      fireEvent.click(await screen.findByRole('option', { name: 'News' }));
    });
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Publish' })),
    );

    expect(createArtistPost).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'Big news', category: 'NEWS' }),
    );
  });

  it('refuses a past publish time and a non-web link', async () => {
    await renderDialog();

    await change('Body', 'Hello');
    await change('Publish at (optional)', '2001-01-01T10:00');
    expect(screen.getByText(/Pick a time in the future/)).toBeInTheDocument();

    await change('Publish at (optional)', '');
    await change('Link (optional)', 'javascript:alert(1)');
    expect(screen.getByText(/full web address/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
  });
});

describe('PostDialog - editing', () => {
  it('saves edits to a published post without touching its publish time', async () => {
    updateArtistPost.mockResolvedValue({ ok: true, data: basePost });
    await renderDialog(basePost);

    expect(screen.queryByLabelText('Publish at (optional)')).toBeNull();
    expect(screen.getByLabelText('Body')).toHaveValue('Dates are up');

    await change('Body', 'New dates are up');
    await change('Link (optional)', '');
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Save' })),
    );

    expect(updateArtistPost).toHaveBeenCalledWith('post-1', {
      title: 'Tour',
      body: 'New dates are up',
      linkUrl: null,
      linkLabel: null,
    });
  });

  it('publishes a scheduled post now when its time is cleared', async () => {
    const scheduled = { ...basePost, publishAt: '2099-01-01T10:00:00.000Z' };
    updateArtistPost.mockResolvedValue({ ok: true, data: basePost });
    await renderDialog(scheduled);

    expect(screen.getByLabelText('Publish at (optional)')).not.toHaveValue('');
    await change('Publish at (optional)', '');
    const before = Date.now();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Save' })),
    );

    const patch = updateArtistPost.mock.calls[0]![1] as {
      publishAt: string;
    };
    expect(Date.parse(patch.publishAt)).toBeGreaterThanOrEqual(before - 1000);
    expect(Date.parse(patch.publishAt)).toBeLessThanOrEqual(Date.now());
  });

  it('leaves the publish time alone when a scheduled post is saved unchanged', async () => {
    const scheduled = { ...basePost, publishAt: '2099-01-01T10:00:00.000Z' };
    updateArtistPost.mockResolvedValue({ ok: true, data: scheduled });
    await renderDialog(scheduled);

    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Save' })),
    );

    expect(updateArtistPost.mock.calls[0]![1]).not.toHaveProperty('publishAt');
  });

  it('re-crops an existing post image from its kept original', async () => {
    const withImage = {
      ...basePost,
      images: ['https://cdn/posts/aino/post-1.webp'],
    };
    originals.fetchImageOriginal.mockResolvedValue({
      originalKey: 'originals/aino/posts/post-1.png',
      originalUrl: 'https://s3/originals/aino/posts/post-1.png?sig',
      crop: { x: 5, y: 5, width: 400, height: 300 },
    });
    fileFromUrl.mockResolvedValue(
      new File(['x'], 'post.png', { type: 'image/png' }),
    );
    updateArtistPost.mockResolvedValue({ ok: true, data: withImage });
    uploadArtistPostImage.mockResolvedValue({
      ok: true,
      data: withImage,
      key: 'posts/aino/post-1/image-new.webp',
    });
    originals.linkImageOriginal.mockResolvedValue(null);
    await renderDialog(withImage);

    expect(
      await screen.findByTestId('post-dialog-existing-image'),
    ).toBeInTheDocument();
    const recrop = await screen.findByRole('button', { name: 'Re-crop' });
    await act(async () => {
      fireEvent.click(recrop);
    });
    expect(
      JSON.parse(screen.getByTestId('crop-dialog').dataset.initialCrop!),
    ).toEqual({ x: 5, y: 5, width: 400, height: 300 });
    await confirmImageCrop();
    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Save' })),
    );

    expect(uploadArtistPostImage).toHaveBeenCalledWith(
      'post-1',
      expect.any(File),
    );
    expect(originals.linkImageOriginal).toHaveBeenCalledWith(
      'posts/aino/post-1/image-new.webp',
      'originals/aino/posts/post-1.png',
      { x: 10, y: 20, width: 300, height: 300 },
    );
  });
});
