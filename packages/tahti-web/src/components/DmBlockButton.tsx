import { BanIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { blockUser, unblockUser } from '../api/blocks';
import { ConfirmDialog } from './ConfirmDialog';

export function DmBlockButton({
  username,
  displayName,
  blocked,
  onChange,
}: {
  username: string;
  displayName: string;
  blocked: boolean;
  onChange: (blocked: boolean) => void;
}) {
  const { t } = useTranslation(['web', 'community']);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const unblock = () => {
    setBusy(true);
    void unblockUser(username).then((result) => {
      setBusy(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onChange(false);
      toast.success(t('community:dm.unblockedNamed', { name: displayName }));
    });
  };

  const block = () => {
    setConfirming(false);
    setBusy(true);
    void blockUser(username).then((result) => {
      setBusy(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onChange(true);
      toast.success(t('community:dm.blockedNamed', { name: displayName }));
    });
  };

  return (
    <>
      <Button
        size="sm"
        variant="text"
        disabled={busy}
        onClick={blocked ? unblock : () => setConfirming(true)}
        className="gap-1.5"
      >
        <BanIcon size={14} aria-hidden />
        {blocked ? t('community:dm.unblock') : t('community:dm.block')}
      </Button>
      <ConfirmDialog
        destructive
        isOpen={confirming}
        title={t('community:dm.blockConfirmTitle', { name: displayName })}
        description={t('community:dm.blockConfirmDescription')}
        confirmLabel={t('community:dm.block')}
        onCancel={() => setConfirming(false)}
        onConfirm={block}
      />
    </>
  );
}
