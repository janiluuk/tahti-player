import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, InlineError } from '@tahti-player/ui';

import { provisionChannel } from '../api/channel-provision';
import { useAuthStore } from '../stores/authStore';
import { useChannelSetupModalStore } from '../stores/channelSetupModalStore';
import { ChannelControlsWidget } from './ChannelControlsWidget';
import { ChannelDesigner } from './ChannelDesigner';

export function ChannelSetupDialog() {
  const { t } = useTranslation('web');
  const isOpen = useChannelSetupModalStore((state) => state.isOpen);
  const close = useChannelSetupModalStore((state) => state.close);
  const user = useAuthStore((state) => state.user);
  const profileLoaded = useAuthStore((state) => state.profileLoaded);
  const refresh = useAuthStore((state) => state.refresh);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [designStep, setDesignStep] = useState(false);

  const createChannel = async () => {
    setBusy(true);
    setError(null);
    const result = await provisionChannel();
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    await refresh();
    setBusy(false);
    setDesignStep(true);
    toast.success(i18n.t('web:toasts.channelCreated'));
  };

  if ((user?.channel || !profileLoaded) && !designStep) {
    return null;
  }

  if (designStep && user?.channel) {
    return (
      <Dialog.Root
        isOpen={isOpen}
        onClose={() => {
          setDesignStep(false);
          close();
        }}
        className="max-w-4xl"
      >
        <Dialog.Title>{t('channelSetup.designYourChannel')}</Dialog.Title>
        <Dialog.Description>
          {t('channelSetup.chooseTheLookForYour')}
        </Dialog.Description>
        <div className="mt-4 max-h-[65vh] overflow-auto">
          <ChannelControlsWidget
            sections={[
              {
                id: 'channel-design',
                title: t('channelSetupDialogFields.channelAppearance'),
                children: (
                  <ChannelDesigner
                    displayName={user.displayName}
                    username={user.username}
                    channelSlug={user.channel.slug}
                    avatarUrl={user.avatarUrl}
                    livePreview={false}
                  />
                ),
              },
            ]}
          />
        </div>
        <Dialog.Actions>
          <Button
            onClick={() => {
              setDesignStep(false);
              close();
            }}
          >
            {t('channelSetup.finishSetup')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    );
  }

  const domain = `${user?.username ?? t('channelSetup.yourName')}.tahti.live`;

  return (
    <Dialog.Root isOpen={isOpen} onClose={close} className="max-w-lg">
      <Dialog.Title>{t('channelSetup.createYourChannel')}</Dialog.Title>
      <Dialog.Description>
        {t('channelSetup.createDomainDescription', { domain })}
      </Dialog.Description>
      {error ? <InlineError className="mt-4">{error}</InlineError> : null}
      <Dialog.Actions>
        <Button variant="text" size="sm" onClick={close} disabled={busy}>
          {t('channelSetup.cancel')}
        </Button>
        <Button onClick={() => void createChannel()} disabled={busy || !user}>
          {!busy ? <PlusIcon size={14} aria-hidden className="mr-1.5" /> : null}
          {busy
            ? t('channelSetup.creating')
            : t('channelSetup.createDomain', { domain })}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
