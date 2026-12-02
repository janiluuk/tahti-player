import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, InlineError, Input } from '@tahti-player/ui';

import {
  deleteAdminUserAccount,
  type AdminAccountDeletionResult,
  type AdminUserDetail,
} from '../../api/admin';
import { StudioPanel } from '../StudioPanel';

export function AdminUserDeletePanel({
  user,
  isSelf,
  onDeleted,
}: {
  user: Pick<AdminUserDetail, 'id' | 'username' | 'displayName' | 'isBoard'>;
  isSelf: boolean;
  onDeleted?: (result: AdminAccountDeletionResult) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<AdminAccountDeletionResult | null>(null);

  const blocked = isSelf
    ? t('admin:adminUserDeletePanelBatch34.cannotDeleteSelf')
    : user.isBoard
      ? t('admin:adminUserDeletePanelBatch34.removeBoardRoleFirst')
      : null;

  const close = () => {
    if (busy) {
      return;
    }
    setOpen(false);
    setTyped('');
    setError(null);
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const result = await deleteAdminUserAccount(user.id);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
    setDone(result.data);
    onDeleted?.(result.data);
  };

  return (
    <StudioPanel
      title={t('admin:adminUserDelete.deleteAccount2')}
      description={t('admin:adminUserDelete.gdprDeletionPersonalDataIs')}
    >
      {done ? (
        <p className="text-sm" role="status">
          {t('admin:adminUserDeletePanelBatch34.accountDeleted', {
            subscriptions: done.fanSubscriptionsCanceled,
            signups: done.newsletterSubscribersRemoved,
          })}
        </p>
      ) : (
        <>
          {blocked ? (
            <p className="text-foreground-secondary text-sm">{blocked}</p>
          ) : null}
          <Button
            size="sm"
            intent="danger"
            disabled={Boolean(blocked)}
            onClick={() => setOpen(true)}
          >
            <Trash2Icon size={14} aria-hidden className="mr-1.5" />
            {t('admin:adminUserDelete.deleteAccount')}
          </Button>
        </>
      )}

      <Dialog.Root isOpen={open} onClose={close}>
        <Dialog.Title>
          {t('admin:adminUserDeletePanelText.title', {
            name: user.displayName,
          })}
        </Dialog.Title>
        <Dialog.Description>
          {t('admin:adminUserDeletePanelText.body', {
            username: user.username,
          })}
        </Dialog.Description>
        <Input
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label={t('admin:adminUserDelete.usernameToConfirm')}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          placeholder={user.username}
        />
        {error ? <InlineError className="mt-2">{error}</InlineError> : null}
        <Dialog.Actions>
          <Dialog.Close>{t('admin:adminUserDelete.cancel')}</Dialog.Close>
          <Button
            intent="danger"
            disabled={busy || typed.trim() !== user.username}
            onClick={() => void confirm()}
          >
            {busy
              ? t('admin:adminUserDeletePanelStates.deleting')
              : t('admin:adminUserDeletePanelStates.deleteAccount')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </StudioPanel>
  );
}
