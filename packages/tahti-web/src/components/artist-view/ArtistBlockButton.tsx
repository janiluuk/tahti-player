import { BanIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Tooltip } from '@tahti-player/ui';

import { blockUser, fetchBlockedUsers, unblockUser } from '../../api/blocks';
import { webT } from '../../lib/webT';
import { useAuthStore } from '../../stores/authStore';
import { ConfirmDialog } from '../ConfirmDialog';

/** Block or unblock an artist from their page. Signed-in visitors only;
 * blocking asks first and the artist is not told. */
export function useArtistBlock(username: string, displayName: string) {
  const { t } = useTranslation('web');
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn) {
      return undefined;
    }
    let cancelled = false;
    void fetchBlockedUsers().then((list) => {
      if (!cancelled) {
        setBlocked(list.some((b) => b.username === username));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn, username]);

  const change = (next: boolean) => {
    setConfirming(false);
    setBusy(true);
    void (next ? blockUser(username) : unblockUser(username)).then((result) => {
      setBusy(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setBlocked(next);
      toast.success(
        next
          ? webT()('strings50n.blockedNamed', { name: displayName })
          : webT()('strings50n.unblockedNamed', { name: displayName }),
      );
    });
  };

  return {
    available: signedIn && blocked !== null,
    blocked: blocked === true,
    busy,
    label: blocked
      ? webT()('strings50n.unblockNamed', { name: displayName })
      : webT()('strings50n.blockNamed', { name: displayName }),
    toggle: () => (blocked ? change(false) : setConfirming(true)),
    dialog: (
      <ConfirmDialog
        destructive
        isOpen={confirming}
        title={t('artistBlockButtonLabels.blockDisplayname', { displayName })}
        description={t('artistBlockButton.youWonTBeAble')}
        confirmLabel={t('artistBlockButton.block')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => change(true)}
      />
    ),
  };
}

export function ArtistBlockButton({
  username,
  displayName,
}: {
  username: string;
  displayName: string;
}) {
  const { t } = useTranslation('web');
  const block = useArtistBlock(username, displayName);
  if (!block.available) {
    return null;
  }
  return (
    <>
      <Tooltip
        content={
          block.blocked
            ? t('artistBlockButtonStates.unblock')
            : t('artistBlockButtonStates.block')
        }
        side="top"
      >
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={block.label}
          aria-pressed={block.blocked}
          disabled={block.busy}
          onClick={block.toggle}
        >
          <BanIcon size={14} aria-hidden />
        </Button>
      </Tooltip>
      {block.dialog}
    </>
  );
}
