import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  Textarea,
  Toggle,
} from '@tahti-player/ui';

import { type AdminAddon } from '../../../api/admin';
import { ConfirmDialog } from '../../../components/ConfirmDialog';

const RENDERS_BY_DEFAULT_KEYS = {
  LISTENER: 'admin:manageDialogBatch33.rendersByDefaultListener',
  ARTIST: 'admin:manageDialogBatch33.rendersByDefaultArtist',
  ADMIN: 'admin:manageDialogBatch33.rendersByDefaultAdmin',
} as const satisfies Record<AdminAddon['scope'], string>;

export function ManageDialog({
  addon,
  pending,
  error,
  onClose,
  onSetEnabledByDefault,
  onSetDefaultConfig,
  onDisable,
}: {
  addon: AdminAddon | null;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSetEnabledByDefault: (addon: AdminAddon, value: boolean) => void;
  onSetDefaultConfig: (addon: AdminAddon, json: string) => void;
  onDisable: (addon: AdminAddon) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);

  const [configText, setConfigText] = useState('');
  const [configError, setConfigError] = useState<string | null>(null);
  const [confirmDisable, setConfirmDisable] = useState(false);

  useEffect(() => {
    if (addon) {
      setConfigText(
        addon.defaultConfigJson
          ? JSON.stringify(addon.defaultConfigJson, null, 2)
          : '',
      );
      setConfigError(null);
    }
  }, [addon]);

  return (
    <Dialog.Root isOpen={addon !== null} onClose={onClose} className="max-w-lg">
      <Dialog.Title>
        {t('admin:manageDialogBatch33.title', { name: addon?.name ?? '' })}
      </Dialog.Title>
      {addon && (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = configText.trim();
            if (!trimmed) {
              onSetDefaultConfig(addon, '');
              return;
            }
            try {
              JSON.parse(trimmed);
            } catch {
              setConfigError(t('manageDialogBatch33.invalidJson'));
              return;
            }
            onSetDefaultConfig(addon, trimmed);
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">
                {t('admin:manageDialog.enabledByDefault')}
              </p>
              <p className="text-foreground-secondary text-xs">
                {t(RENDERS_BY_DEFAULT_KEYS[addon.scope])}
              </p>
            </div>
            <Toggle
              checked={addon.enabledByDefault}
              disabled={pending}
              label={t('admin:manageDialog.enabledByDefault')}
              onChange={(checked) => onSetEnabledByDefault(addon, checked)}
            />
          </div>
          <Textarea
            submitOnModEnter
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('admin:manageDialog.defaultSettingsJson')}
            description={t(
              'admin:manageDialog.startingSettingsEveryNewInstall',
            )}
            aria-invalid={configError ? true : undefined}
            value={configText}
            rows={5}
            placeholder="{}"
            onChange={(event) => {
              setConfigText(event.target.value);
              setConfigError(null);
            }}
          />
          {configError ? <InlineError>{configError}</InlineError> : null}
          {error ? <InlineError>{error}</InlineError> : null}
          <div className="border-border flex items-center justify-between border-t pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => setConfirmDisable(true)}
            >
              {t('admin:manageDialog.disableAddOn')}
            </Button>
            <Button disabled={pending} type="submit">
              {t('admin:manageDialog.saveSettings')}
            </Button>
          </div>
        </form>
      )}
      <ConfirmDialog
        destructive
        isOpen={confirmDisable}
        title={
          addon
            ? t('admin:adminAddons.disableTitleNamed', { name: addon.name })
            : t('admin:adminAddons.disableTitle')
        }
        description={t('admin:adminAddons.disableDescription')}
        confirmLabel={t('admin:adminAddons.disableConfirm')}
        onCancel={() => setConfirmDisable(false)}
        onConfirm={() => {
          setConfirmDisable(false);
          if (addon) {
            onDisable(addon);
          }
        }}
      />
    </Dialog.Root>
  );
}
