import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { confirmImageCrop } from '../test/imageCropMock';
import { RoundImageUploadButton } from './RoundImageUploadButton';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../test/imageCropMock')).MockImageCropDialog,
}));

const { toast } = vi.hoisted(() => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock('sonner', () => ({ toast }));

function fileInput() {
  return document.querySelector('input[type="file"]') as HTMLInputElement;
}

describe('RoundImageUploadButton upload error handling', () => {
  it('does not leave the button stuck busy when the upload throws', async () => {
    const upload = vi.fn().mockRejectedValue(new Error('network down'));
    render(
      <RoundImageUploadButton
        label="Avatar"
        value={null}
        onChange={vi.fn()}
        upload={upload}
      />,
    );

    const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });
    await act(async () => {
      fireEvent.change(fileInput(), { target: { files: [file] } });
    });
    expect(screen.getByTestId('crop-dialog').dataset.shape).toBe('round');
    await confirmImageCrop();

    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'a.webp', type: 'image/webp' }),
    );
    expect(toast.error).toHaveBeenCalledWith('Could not upload the avatar.');
    expect(screen.getByRole('button', { name: 'Change avatar' })).toBeEnabled();
  });
});

describe('RoundImageUploadButton file picking', () => {
  it('opens the file picker from an empty slot with the given types', () => {
    render(
      <RoundImageUploadButton
        label="Avatar"
        value={null}
        onChange={vi.fn()}
        accept="image/png,image/gif"
      />,
    );
    const click = vi.spyOn(fileInput(), 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Change avatar' }));
    expect(click).toHaveBeenCalled();
    expect(fileInput().accept).toBe('image/png,image/gif');
    expect(fileInput().tabIndex).toBe(-1);
    expect(fileInput().getAttribute('aria-hidden')).toBe('true');
  });
});
