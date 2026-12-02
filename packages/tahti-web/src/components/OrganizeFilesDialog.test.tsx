import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  NativeCatalog,
  NativeOrganizeUndo,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { forgetLastOrganize, OrganizeFilesDialog } from './OrganizeFilesDialog';

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('sonner', () => ({ toast }));

afterEach(() => {
  cleanup();
  forgetLastOrganize();
  vi.clearAllMocks();
});

const undo: NativeOrganizeUndo = {
  mode: 'move',
  destination: '/out',
  steps: [{ id: 'a', from: '/in/a.flac', to: '/out/A/a.flac', rootId: null }],
};

function setup(catalog: Partial<NativeCatalog> = {}) {
  const organizePreview = vi.fn(async () => ({
    items: [
      {
        id: 'a',
        from: '/in/a.flac',
        to: '/out/A/B/a.flac',
        status: 'ready' as const,
      },
      {
        id: 'b',
        from: '/in/b.flac',
        to: '/out/A/B/b.flac',
        status: 'ready' as const,
      },
    ],
    ready: 2,
    unchanged: 0,
    collisions: 0,
    missing: 0,
    originalsInWatchedFolders: 0,
  }));
  const organizeApply = vi.fn(async () => ({
    done: 1,
    skipped: 0,
    errors: [],
    undo,
  }));
  const organizeUndo = vi.fn(async () => ({ done: 1, skipped: 0, errors: [] }));
  const onChanged = vi.fn();
  const library = {
    catalog: {
      organizePickDestination: vi.fn(async () => '/out'),
      organizePreview,
      organizeApply,
      organizeUndo,
      ...catalog,
    },
  } as unknown as TahtiNativeLibrary;
  const view = (
    <OrganizeFilesDialog
      isOpen
      onClose={() => undefined}
      ids={['a', 'b']}
      onChanged={onChanged}
      library={library}
    />
  );
  const result = render(view);
  return {
    organizePreview,
    organizeApply,
    organizeUndo,
    onChanged,
    rerender: () => {
      result.unmount();
      render(view);
    },
  };
}

describe('OrganizeFilesDialog per-track layout', () => {
  it('gives one track its own layout in the preview and the apply', async () => {
    const { organizePreview, organizeApply } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    await screen.findByText(/2 files will be copied/);
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit the layout for b.flac' }),
    );
    const input = screen.getByLabelText('Layout for b.flac');
    expect(input).toHaveValue('{albumArtist}/{album}/{disc}{track} - {title}');
    fireEvent.change(input, { target: { value: 'Singles/{title}' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() =>
      expect(organizePreview).toHaveBeenLastCalledWith(
        expect.objectContaining({
          trackTemplates: { b: 'Singles/{title}' },
        }),
      ),
    );
    expect(await screen.findByText(/own layout/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy files' }));
    await waitFor(() =>
      expect(organizeApply).toHaveBeenCalledWith(
        expect.objectContaining({ trackTemplates: { b: 'Singles/{title}' } }),
        false,
      ),
    );
  });

  it('drops the override when the layout is set back to the shared one', async () => {
    const { organizePreview } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    await screen.findByText(/2 files will be copied/);
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit the layout for a.flac' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText(/2 files will be copied/);
    expect(organizePreview).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ trackTemplates: expect.anything() }),
    );
    expect(screen.queryByText(/own layout/)).not.toBeInTheDocument();
  });
});

describe('OrganizeFilesDialog undo', () => {
  it('offers Undo on the result toast and remembers the last organize', async () => {
    const { organizeUndo, onChanged, rerender } = setup();
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    await screen.findByText(/2 files will be copied/);
    fireEvent.click(screen.getByRole('button', { name: 'Copy files' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    const [, options] = toast.success.mock.calls[0] as [
      string,
      { action: { label: string; onClick: () => void } },
    ];
    expect(options.action.label).toBe('Undo');

    rerender();
    expect(
      screen.getByText('Your last organize moved 1 file.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Undo last organize/ }));
    await waitFor(() => expect(organizeUndo).toHaveBeenCalledWith(undo));
    await waitFor(() =>
      expect(toast.success).toHaveBeenLastCalledWith(
        'Put 1 file back.',
        expect.anything(),
      ),
    );
    expect(onChanged).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('organize-undo-last')).not.toBeInTheDocument();
  });

  it('reports tracks the undo had to leave alone', async () => {
    const organizeUndo = vi.fn(async () => ({
      done: 0,
      skipped: 1,
      errors: ['/out/A/a.flac: changed since it was organized'],
    }));
    setup({ organizeUndo });
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    await screen.findByText(/2 files will be copied/);
    fireEvent.click(screen.getByRole('button', { name: 'Copy files' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    const [, options] = toast.success.mock.calls[0] as [
      string,
      { action: { onClick: () => void } },
    ];
    options.action.onClick();
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Nothing was put back.', {
        description:
          '1 left alone because it changed since (/out/A/a.flac: changed since it was organized)',
      }),
    );
    expect(organizeUndo).toHaveBeenCalledWith(undo);
  });
});
