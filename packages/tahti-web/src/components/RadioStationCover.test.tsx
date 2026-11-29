// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  listMockInternetRadioPresets,
  resetMockInternetRadioPresets,
} from '../api/internetRadioPresetsMockStore';
import type { AuthUser } from '../api/types';
import { useAuthStore } from '../stores/authStore';
import { useListenerWidgetsStore } from '../stores/listenerWidgetsStore';
import { confirmImageCrop } from '../test/imageCropMock';
import { RadioStationCover } from './RadioStationCover';

vi.mock('@tahti-player/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tahti-player/ui')>()),
  ImageCropDialog: (await import('../test/imageCropMock')).MockImageCropDialog,
}));

const mountedRoots: Root[] = [];

const BOARD_USER: AuthUser = {
  id: 'board-1',
  email: 'board@tahti.live',
  username: 'board',
  displayName: 'Board',
  role: 'BOARD',
  isBoard: true,
};

const ARTIST_USER: AuthUser = {
  id: 'artist-1',
  email: 'artist@tahti.live',
  username: 'artist',
  displayName: 'Artist',
  role: 'ARTIST',
};

function renderCover(user: AuthUser | null): {
  container: HTMLDivElement;
  root: Root;
} {
  useAuthStore.setState({ user, hydrated: true, loading: false });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push(root);
  act(() => {
    root.render(
      <RadioStationCover
        src="/radio-logos/radio-helsinki.png"
        label="Radio Helsinki"
        stationName="Radio Helsinki"
        catalogStationId="radio-helsinki"
      />,
    );
  });
  return { container, root };
}

describe('RadioStationCover', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '1');
    localStorage.clear();
    resetMockInternetRadioPresets();
    useListenerWidgetsStore.setState({
      installedTypeIds: [],
      instances: [],
      enabledStationIds: [],
      stationOverrides: {},
    });
  });

  afterEach(() => {
    act(() => {
      mountedRoots.splice(0).forEach((root) => root.unmount());
    });
    document.body.replaceChildren();
    vi.unstubAllEnvs();
  });

  it('hides the edit control for non-admins', () => {
    const { container } = renderCover(ARTIST_USER);
    expect(
      container.querySelector('[data-testid="radio-station-cover-edit"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-testid="radio-station-cover-image"]'),
    ).not.toBeNull();
  });

  it('shows a hover edit control for admins and persists a replacement', async () => {
    const { container } = renderCover(BOARD_USER);
    const edit = container.querySelector(
      '[data-testid="radio-station-cover-edit"]',
    );
    expect(edit).not.toBeNull();
    expect(edit?.getAttribute('aria-label')).toBe('Edit Radio Helsinki cover');

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(input.tabIndex).toBe(-1);
    expect(input.getAttribute('aria-hidden')).toBe('true');
    const file = new File([Uint8Array.from([137, 80, 78, 71])], 'cover.png', {
      type: 'image/png',
    });
    await act(async () => {
      Object.defineProperty(input, 'files', {
        configurable: true,
        value: [file],
      });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await confirmImageCrop();

    await vi.waitFor(() => {
      expect(
        useListenerWidgetsStore.getState().stationOverrides['radio-helsinki']
          ?.logoUrl,
      ).toMatch(/^data:image\/webp/);
    });
    expect(
      listMockInternetRadioPresets().find((p) => p.name === 'Radio Helsinki')
        ?.iconUrl,
    ).toMatch(/^data:image\/webp/);
  });

  it('opens a Change-only preview on click, with no Delete action', async () => {
    const { container } = renderCover(BOARD_USER);
    const previewTrigger = container.querySelector(
      '[aria-label="Preview Radio Helsinki cover"]',
    ) as HTMLButtonElement;
    expect(previewTrigger).not.toBeNull();

    await act(async () => {
      previewTrigger.click();
    });

    const dialogButtons = Array.from(document.querySelectorAll('button')).map(
      (b) => b.textContent,
    );
    expect(dialogButtons).toContain('Change');
    expect(dialogButtons).not.toContain('Delete');
  });
});
