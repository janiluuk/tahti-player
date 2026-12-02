// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as api from '../../../api/profile-logo';
import { confirmImageCrop } from '../../../test/imageCropMock';
import { ProfileLogoSection } from './ProfileLogoSection';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../../../test/imageCropMock'))
    .MockImageCropDialog,
}));

const originals = vi.hoisted(() => ({
  fetchImageOriginal: vi.fn(async () => null as unknown),
  saveImageOriginal: vi.fn(),
  linkImageOriginal: vi.fn(),
}));
vi.mock('../../../api/image-originals', () => originals);

const fileFromUrl = vi.hoisted(() => vi.fn());
vi.mock('../../../lib/imageSlots', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/imageSlots')>()),
  imageFileFromUrl: fileFromUrl,
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

describe('ProfileLogoSection', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('uploads a logo and defaults it onto the avatar', async () => {
    const upload = vi.spyOn(api, 'uploadProfileLogo').mockResolvedValue({
      ok: true,
      data: { logoUrl: 'https://cdn/logo.png' },
    });
    const onChange = vi.fn();
    const { container } = render(
      <ProfileLogoSection
        logoUrl={null}
        logoPlacement={null}
        onChange={onChange}
      />,
    );
    const file = new File(['x'], 'logo.png', { type: 'image/png' });
    await act(async () => {
      fireEvent.change(container.querySelector('input[type="file"]')!, {
        target: { files: [file] },
      });
    });
    expect(screen.getByTestId('crop-dialog').dataset.aspect).toBe('source');
    await confirmImageCrop();
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'logo.webp', type: 'image/webp' }),
    );
    expect(onChange).toHaveBeenCalledWith({
      logoUrl: 'https://cdn/logo.png',
      logoPlacement: 'AVATAR',
    });
  });

  it('moves the logo onto the cover and removes it', async () => {
    const place = vi
      .spyOn(api, 'setProfileLogoPlacement')
      .mockResolvedValue({ ok: true });
    vi.spyOn(api, 'removeProfileLogo').mockResolvedValue({ ok: true });
    const onChange = vi.fn();
    render(
      <ProfileLogoSection
        logoUrl="https://cdn/logo.png"
        logoPlacement="AVATAR"
        onChange={onChange}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('radio', { name: 'On cover' }));
    });
    expect(place).toHaveBeenCalledWith('COVER');
    expect(onChange).toHaveBeenLastCalledWith({
      logoUrl: 'https://cdn/logo.png',
      logoPlacement: 'COVER',
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove logo' }));
    });
    expect(onChange).toHaveBeenLastCalledWith({
      logoUrl: null,
      logoPlacement: 'AVATAR',
    });
  });

  it('re-crops the logo from its kept original', async () => {
    originals.fetchImageOriginal.mockResolvedValueOnce({
      originalKey: 'originals/aino/logo.png',
      originalUrl: 'https://s3/originals/aino/logo.png?sig',
      crop: { x: 5, y: 5, width: 400, height: 200 },
    });
    const link = originals.linkImageOriginal.mockResolvedValue(null);
    fileFromUrl.mockResolvedValue(
      new File(['x'], 'logo.png', { type: 'image/png' }),
    );
    vi.spyOn(api, 'uploadProfileLogo').mockResolvedValue({
      ok: true,
      data: { logoUrl: 'https://cdn/logo-2.webp', logoKey: 'avatars/aino/l2' },
    });
    const onChange = vi.fn();
    render(
      <ProfileLogoSection
        logoUrl="https://cdn/logo.png"
        logoPlacement="COVER"
        onChange={onChange}
      />,
    );
    const recrop = await screen.findByRole('button', { name: 'Re-crop' });
    await act(async () => {
      fireEvent.click(recrop);
    });
    expect(
      JSON.parse(screen.getByTestId('crop-dialog').dataset.initialCrop!),
    ).toEqual({ x: 5, y: 5, width: 400, height: 200 });
    await confirmImageCrop();
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({
        logoUrl: 'https://cdn/logo-2.webp',
        logoPlacement: 'COVER',
      }),
    );
    expect(link).toHaveBeenCalledWith(
      'avatars/aino/l2',
      'originals/aino/logo.png',
      { x: 10, y: 20, width: 300, height: 300 },
    );
  });
});
