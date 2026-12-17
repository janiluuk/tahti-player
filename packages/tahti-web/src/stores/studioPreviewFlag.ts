import { create } from 'zustand';

type StudioPreviewState = {
  active: boolean;
  enter: () => void;
  exit: () => void;
};

/**
 * Whether the anonymous Studio preview is on. Kept free of app imports so
 * `api/mode.ts` can read it without an import cycle through the auth store
 * and the API client.
 */
export const useStudioPreviewStore = create<StudioPreviewState>((set) => ({
  active: false,
  enter: () => set({ active: true }),
  exit: () => set({ active: false }),
}));

export function isStudioPreviewActive(): boolean {
  return useStudioPreviewStore.getState().active;
}
