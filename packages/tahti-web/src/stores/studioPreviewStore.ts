import type { AuthUser } from '../api/types';
import { useAuthStore } from './authStore';
import { useStudioPreviewStore } from './studioPreviewFlag';

export {
  isStudioPreviewActive,
  useStudioPreviewStore,
} from './studioPreviewFlag';

export const STUDIO_PREVIEW_USER: AuthUser = {
  id: 'studio-preview-artist',
  email: 'preview@tahti.live',
  username: 'northern-lights',
  displayName: 'Northern Lights',
  role: 'ARTIST',
  isBoard: false,
  isMember: true,
  channel: {
    slug: 'northern-lights',
    state: 'OFFLINE',
  },
};

/** Returns the signed-in user, or the demo artist while exploring Studio anonymously. */
export function useStudioUser(): AuthUser | null {
  const user = useAuthStore((state) => state.user);
  const preview = useStudioPreviewStore((state) => state.active);
  return user ?? (preview ? STUDIO_PREVIEW_USER : null);
}
