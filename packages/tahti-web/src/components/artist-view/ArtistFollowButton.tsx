import { UserCheckIcon, UserPlusIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { useAuthModalStore } from '../../stores/authModalStore';
import { useAuthStore } from '../../stores/authStore';

/** Labelled Follow / Following toggle on the artist page; the heart stays
 * reserved for likes. A visitor with no account gets the sign-in dialog
 * instead of a missing button. */
export function ArtistFollowButton({
  displayName,
  following,
  busy,
  onToggle,
}: {
  displayName: string;
  following: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation('web');
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const pressed = signedIn && following;
  const Icon = pressed ? UserCheckIcon : UserPlusIcon;
  return (
    <Button
      size="sm"
      variant={pressed ? 'secondary' : 'default'}
      disabled={busy}
      aria-pressed={signedIn ? pressed : undefined}
      aria-label={
        signedIn
          ? t(pressed ? 'actions.followingArtist' : 'actions.followArtist', {
              name: displayName,
            })
          : t('actions.logInToFollow', { name: displayName })
      }
      onClick={() =>
        signedIn ? onToggle() : useAuthModalStore.getState().open('login')
      }
      className="gap-1.5"
      data-testid="artist-follow-button"
    >
      <Icon size={14} aria-hidden />
      {pressed ? t('actions.following') : t('actions.follow')}
    </Button>
  );
}
