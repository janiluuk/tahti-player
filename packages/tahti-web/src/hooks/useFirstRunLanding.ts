import { useNavigate, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { fetchStudioSoundCount } from '../api/studio';
import { hasStudioAccess } from '../lib/accountRoles';
import {
  landingAfterSignIn,
  needsTrackCount,
  takeInteractiveSignIn,
} from '../lib/firstRunLanding';
import { useAuthStore } from '../stores/authStore';

/** Moves the user off the signed-out page they signed in from, and a new
 * artist (no tracks yet) from Listen to Studio. Waits for the full profile,
 * because the login summary does not say whether the account has a channel. */
export function useFirstRunLanding() {
  const router = useRouter();
  const navigate = useNavigate();
  const userId = useAuthStore((s) => s.user?.id);
  const profileLoaded = useAuthStore((s) => s.profileLoaded);

  useEffect(() => {
    if (!userId || !profileLoaded || !takeInteractiveSignIn()) {
      return;
    }
    const isArtist = hasStudioAccess(useAuthStore.getState().user);
    const startPath = router.state.location.pathname;
    const land = (hasTracks: boolean | null) => {
      const pathname = router.state.location.pathname;
      if (pathname !== startPath) {
        return;
      }
      const destination = landingAfterSignIn({ isArtist, hasTracks, pathname });
      if (destination) {
        void navigate({ to: destination });
      }
    };
    if (needsTrackCount(startPath, isArtist)) {
      void fetchStudioSoundCount().then(({ data, meta }) =>
        land(meta.source === 'api' && meta.reason ? null : data > 0),
      );
    } else {
      land(null);
    }
  }, [navigate, profileLoaded, router, userId]);
}
