import { useBlocker } from '@tanstack/react-router';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog } from '@tahti-player/ui';

/** Asks before an in-app navigation, refresh or tab close would drop a file
 * that is still being sent to storage. */
export function SoundUploadLeaveGuard({
  isSending,
}: {
  isSending: () => boolean;
}) {
  const { t } = useTranslation('web');
  const guard = useBlocker({
    shouldBlockFn: isSending,
    enableBeforeUnload: isSending,
    withResolver: true,
  });

  return (
    <Dialog.Root
      isOpen={guard.status === 'blocked'}
      onClose={() => guard.reset?.()}
    >
      <Dialog.Title>{t('uploadProgress.leaveTitle')}</Dialog.Title>
      <Dialog.Description>
        {t('uploadProgress.leaveDescription')}
      </Dialog.Description>
      <Dialog.Actions>
        <Dialog.Close>{t('uploadProgress.stay')}</Dialog.Close>
        <Button intent="danger" onClick={() => guard.proceed?.()}>
          {t('uploadProgress.leave')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
