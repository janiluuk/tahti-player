// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SoundActiveFilterChips } from './SoundActiveFilterChips';
import type { StudioSoundsState } from './useStudioSoundsState';

function state(overrides: Partial<StudioSoundsState> = {}): StudioSoundsState {
  return {
    query: 'ambient',
    setQuery: vi.fn(),
    embedFilter: 'NATIVE',
    setEmbedFilter: vi.fn(),
    contentTypeSelection: [],
    setContentTypeSelection: vi.fn(),
    genreFilter: '',
    setGenreFilter: vi.fn(),
    tagFilters: [],
    removeTagFilter: vi.fn(),
    uploadedFrom: '',
    setUploadedFrom: vi.fn(),
    uploadedTo: '',
    setUploadedTo: vi.fn(),
    yearFilter: '',
    setUploadedYearFilter: vi.fn(),
    bpmMin: '',
    setBpmMin: vi.fn(),
    bpmMax: '',
    setBpmMax: vi.fn(),
    keyFilter: '',
    setKeyFilter: vi.fn(),
    statusFilter: 'ALL',
    setStatusFilter: vi.fn(),
    visibilityFilter: 'ALL',
    setVisibilityFilter: vi.fn(),
    pinnedFilter: 'ALL',
    setPinnedFilter: vi.fn(),
    fallbackFilter: 'ALL',
    setFallbackFilter: vi.fn(),
    filtersActive: true,
    ...overrides,
  } as StudioSoundsState;
}

describe('SoundActiveFilterChips', () => {
  afterEach(() => cleanup());

  it('names active chips and marks them pressed', () => {
    render(<SoundActiveFilterChips state={state()} />);
    const chip = screen.getByRole('button', {
      name: /Remove .*ambient/i,
    });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });
});
