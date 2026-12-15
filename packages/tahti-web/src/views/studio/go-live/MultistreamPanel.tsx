import { ListMusicIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Checkbox, Dialog, Tooltip } from '@tahti-player/ui';

import {
  deleteRtmpTarget,
  patchRtmpTarget,
  type RtmpTarget,
} from '../../../api/broadcast';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import {
  MulticastConfigureDialog,
  type MulticastConfiguring,
} from '../../../components/MulticastConfigureDialog';
import { PageEmpty, PageError } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { studioT } from '../../../lib/webT';
import {
  multicastProviderLabel,
  multicastProviders,
} from '../../../plugins/multicast';
import {
  noteDestinationBefore,
  useRememberDestinations,
  writeDestinationRestore,
} from './broadcastSoftware';

export function MultistreamPanel({
  targets,
  reload,
  loadError = null,
}: {
  targets: RtmpTarget[];
  reload: () => void | Promise<void>;
  loadError?: string | null;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [showAddDestination, setShowAddDestination] = useState(false);
  const [configuringDestination, setConfiguringDestination] =
    useState<MulticastConfiguring | null>(null);
  const [pendingDeleteTarget, setPendingDeleteTarget] =
    useState<RtmpTarget | null>(null);
  const [pendingToggle, setPendingToggle] = useState<string | null>(null);
  const [remember, setRemember] = useRememberDestinations();

  const targetName = (target: RtmpTarget) =>
    target.label || multicastProviderLabel(target.provider);

  const onRememberChange = (next: boolean) => {
    setRemember(next);
    if (next) {
      writeDestinationRestore(null);
    }
  };

  const toggle = async (target: RtmpTarget, nextEnabled: boolean) => {
    setPendingToggle(target.id);
    try {
      const result = await patchRtmpTarget(target.id, {
        enabled: nextEnabled,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (!remember) {
        noteDestinationBefore(target.id, target.enabled);
      }
      const name = targetName(target);
      toast.success(
        nextEnabled
          ? t('studio:toasts.multistreamEnabledNamed', { name })
          : t('studio:toasts.multistreamDisabledNamed', { name }),
      );
      void reload();
    } catch {
      toast.error(t('studio:toasts.multistreamCouldNotUpdate'));
    } finally {
      setPendingToggle(null);
    }
  };

  return (
    <>
      <StudioPanel
        title={t('studio:goLivePage.steps.destinations')}
        description={t('studio:multistreamPanel.destinationsForThisSessionAdd')}
        action={
          <div className="flex items-center gap-2">
            <Tooltip
              content={t('studio:multistreamPanel.addDestination')}
              side="top"
            >
              <Button
                size="icon-sm"
                variant="secondary"
                onClick={() => setShowAddDestination(true)}
                aria-label={t('studio:multistreamPanel.addDestination')}
              >
                <PlusIcon size={16} />
              </Button>
            </Tooltip>
          </div>
        }
      >
        {loadError && targets.length === 0 ? (
          <PageError
            title={t('studio:loadErrors.couldNotLoadDestinations')}
            description={loadError}
            onRetry={() => void reload()}
          />
        ) : targets.length === 0 ? (
          <PageEmpty
            title={t('studio:empties.noMultistreamDestinations')}
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setShowAddDestination(true)}
              >
                <PlusIcon size={16} aria-hidden />
                {t('studio:emptyActions.addDestination')}
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {targets.map((target) => (
              <li
                key={target.id}
                className="border-border rounded-lg border px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Checkbox
                      data-testid={`multistream-send-${target.id}`}
                      checked={target.enabled}
                      disabled={pendingToggle === target.id}
                      aria-label={t('studio:multistreamPanel.sendToNamed', {
                        name: targetName(target),
                      })}
                      onChange={(checked) => void toggle(target, checked)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {targetName(target)}
                      </p>
                      <p className="text-foreground-secondary text-xs">
                        {target.enabled
                          ? t('studio:multistreamPanel.sendsThisBroadcast')
                          : t('studio:multistreamPanel.notThisTime')}{' '}
                        · …{target.keyLast4 ?? '????'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Tooltip
                      content={t('studio:multistreamPanel.removeDestination')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        onClick={() => setPendingDeleteTarget(target)}
                        aria-label={studioT()('a11yNamed.remove', {
                          name: target.label || target.provider,
                        })}
                      >
                        <Trash2Icon
                          className="text-accent-red-strong"
                          size={14}
                          aria-hidden
                        />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {targets.length > 0 ? (
          <div className="border-border-subtle mt-4 flex flex-col gap-1 border-t pt-3">
            <Checkbox
              data-testid="multistream-remember"
              label={t('studio:multistreamPanel.rememberChoices')}
              checked={remember}
              onChange={onRememberChange}
            />
            <p className="text-foreground-secondary pl-6 text-xs">
              {remember
                ? t('studio:multistreamPanel.rememberOnHint')
                : t('studio:multistreamPanel.rememberOffHint')}
            </p>
          </div>
        ) : null}
      </StudioPanel>

      <Dialog.Root
        isOpen={showAddDestination}
        onClose={() => setShowAddDestination(false)}
      >
        <Dialog.Title>
          <span className="inline-flex items-center gap-2">
            <ListMusicIcon size={18} aria-hidden />
            {t('studio:multistreamPanel.addMultistreamDestination')}
          </span>
        </Dialog.Title>
        <Dialog.Description>
          {t('studio:multistreamPanel.chooseAPlatformToConfigure')}
        </Dialog.Description>
        <ul className="mt-4 flex flex-col gap-1.5">
          {multicastProviders
            .filter(
              (provider) => !targets.some((t) => t.provider === provider.id),
            )
            .map((provider) => (
              <li key={provider.id}>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => {
                    setShowAddDestination(false);
                    setConfiguringDestination({
                      provider: provider.id,
                      existing: null,
                    });
                  }}
                >
                  {provider.label}
                </Button>
              </li>
            ))}
        </ul>
        <Dialog.Actions>
          <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
      {configuringDestination ? (
        <MulticastConfigureDialog
          configuring={configuringDestination}
          onClose={() => setConfiguringDestination(null)}
          onSaved={() => {
            setConfiguringDestination(null);
            void reload();
          }}
        />
      ) : null}
      <ConfirmDialog
        isOpen={pendingDeleteTarget !== null}
        destructive
        title={
          pendingDeleteTarget
            ? t('studio:multistream.removeTitleNamed', {
                name: pendingDeleteTarget.label || pendingDeleteTarget.provider,
              })
            : t('multistream.removeTitle')
        }
        description={t('studio:multistream.removeDescription')}
        confirmLabel={t('actions.remove')}
        onCancel={() => setPendingDeleteTarget(null)}
        onConfirm={() => {
          const target = pendingDeleteTarget;
          setPendingDeleteTarget(null);
          if (!target) {
            return;
          }
          void deleteRtmpTarget(target.id)
            .then((result) => {
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success(t('studio:toasts.multistreamDestinationRemoved'));
              reload();
            })
            .catch(() => {
              toast.error(t('studio:toasts.multistreamCouldNotRemove'));
            });
        }}
      />
    </>
  );
}
