import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, FilterChips, InlineError } from '@tahti-player/ui';

import { type AdminAddon } from '../../../api/admin';

export function InstallPickerDialog({
  isOpen,
  candidates,
  pending,
  error,
  onCancel,
  onInstall,
}: {
  isOpen: boolean;
  candidates: AdminAddon[];
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onInstall: (widgetId: string) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelected(candidates[0]?.id ?? null);
    }
  }, [isOpen, candidates]);

  return (
    <Dialog.Root isOpen={isOpen} onClose={onCancel} className="max-w-md">
      <Dialog.Title>
        {t('admin:addonInstallPicker.installAWidgetOntoThis')}
      </Dialog.Title>
      <Dialog.Description>
        {t('admin:addonInstallPicker.onlyApprovedAdminSurfaceAdd')}
      </Dialog.Description>
      {candidates.length === 0 ? (
        <p className="text-foreground-secondary text-sm">
          {t('admin:addonInstallPicker.everyApprovedAdminSurfaceAdd')}
        </p>
      ) : (
        <FilterChips
          aria-label={t('admin:addonInstallPicker.widgetToInstall')}
          items={candidates.map((addon) => ({
            id: addon.id,
            label: addon.name,
          }))}
          selected={selected ?? candidates[0].id}
          onChange={setSelected}
        />
      )}
      {error ? <InlineError>{error}</InlineError> : null}
      <Dialog.Actions>
        <Dialog.Close>{t('admin:addonInstallPicker.cancel')}</Dialog.Close>
        <Button
          type="button"
          disabled={pending || !selected || candidates.length === 0}
          onClick={() => selected && onInstall(selected)}
        >
          {t('admin:addonInstallPicker.install')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
