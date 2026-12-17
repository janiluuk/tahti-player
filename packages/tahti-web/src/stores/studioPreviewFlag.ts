import { create } from 'zustand';

import { loadMockFixtures } from '../api/lazy-mock';

type StudioPreviewState = {
  active: boolean;
  enter: () => Promise<void>;
  exit: () => void;
};

/**
 * Whether the anonymous Studio preview is on. Kept free of app imports so
 * `api/mode.ts` can read it without an import cycle through the auth store
 * and the API client.
 */
export const useStudioPreviewStore = create<StudioPreviewState>((set) => ({
  active: false,
  enter: async () => {
    // The sample data lives in the mock fixtures, so load them before the
    // preview can fall back to them.
    await loadMockFixtures();
    set({ active: true });
  },
  exit: () => set({ active: false }),
}));

export function isStudioPreviewActive(): boolean {
  return useStudioPreviewStore.getState().active;
}
