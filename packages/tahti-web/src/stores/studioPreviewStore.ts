import { create } from 'zustand';

import type { AuthUser } from '../api/types';
import { useAuthStore } from './authStore';

export const STUDIO_PREVIEW_USER: AuthUser = {
  id: 'studio-preview-artist',
  email: 'preview@tahti.live',
  username: 'northern-lights',
  displayName: 'Northern Lights',
  role: 'ARTIST',
  isBoard: false,
  isMember: true,
  channel: {
    id: 'ch-preview',
    slug: 'northern-lights',
    displayName: 'Northern Lights',
  },
};

type StudioPreviewState = {
  active: boolean;
  enter: () => void;
  exit: () => void;
};

export const useStudioPreviewStore = create<StudioPreviewState>((set) => ({
  active: false,
  enter: () => set({ active: true }),
  exit: () => set({ active: false }),
}));

export function isStudioPreviewActive(): boolean {
  return useStudioPreviewStore.getState().active;
}

/** Returns the signed-in user, or the demo artist while exploring Studio anonymously. */
export function useStudioUser(): AuthUser | null {
  const user = useAuthStore((state) => state.user);
  const preview = useStudioPreviewStore((state) => state.active);
  return user ?? (preview ? STUDIO_PREVIEW_USER : null);
}
