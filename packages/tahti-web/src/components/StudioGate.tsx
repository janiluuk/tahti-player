import { LayoutDashboard, Lock } from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Alert, Button } from '@tahti-player/ui';

import { hasStudioAccess } from '../lib/accountRoles';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { useChannelSetupModalStore } from '../stores/channelSetupModalStore';
import { useStudioPreviewStore } from '../stores/studioPreviewStore';
import { PageGate, PageLoading } from './PageStates';

type Props = {
  children: ReactNode;
  /** When true, require an artist channel (archive/upload). */
  requireChannel?: boolean;
  /** Inside a page that already has its own `h1`, such as a Library tab. */
  embedded?: boolean;
};

export function StudioGate({
  children,
  requireChannel = true,
  embedded = false,
}: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const profileLoaded = useAuthStore((s) => s.profileLoaded);
  const openAuth = useAuthModalStore((s) => s.open);
  const openChannelSetup = useChannelSetupModalStore((s) => s.open);
  const previewActive = useStudioPreviewStore((s) => s.active);
  const enterPreview = useStudioPreviewStore((s) => s.enter);
  const exitPreview = useStudioPreviewStore((s) => s.exit);

  if (!hydrated) {
    return <PageLoading label={t('loading.loadingSession')} />;
  }

  if (!user && previewActive) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <Alert
          tone="info"
          data-testid="studio-preview-banner"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span>{t('studio:studioGate.previewBanner')}</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => openAuth('login')}
            >
              {t('studio:studioGate.logIn')}
            </Button>
            <Button size="xs" variant="text" onClick={exitPreview}>
              {t('studio:studioGate.exitPreview')}
            </Button>
          </div>
        </Alert>
        {children}
      </div>
    );
  }

  if (!user) {
    return (
      <PageGate
        page={embedded ? null : 'Studio'}
        icon={<Lock size={40} className="opacity-40" />}
        title={t('studio:studioGate.studio')}
        description={t('studio:studioGate.signInToManageYour')}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => void enterPreview()}>
              {t('studio:studioGate.exploreStudio')}
            </Button>
            <Button variant="secondary" onClick={() => openAuth('login')}>
              {t('studio:studioGate.logIn')}
            </Button>
          </div>
        }
      />
    );
  }

  if (!hasStudioAccess(user) && !profileLoaded) {
    return <PageLoading label={t('loading.loadingYourAccount')} />;
  }

  if (!hasStudioAccess(user)) {
    return (
      <PageGate
        page={embedded ? null : 'Studio'}
        icon={<LayoutDashboard size={40} className="opacity-40" />}
        title={t('studio:studioGate.studioIsForArtists')}
        description={`@${user.username} is a listener account. Create your channel to upload, release and broadcast. Listening needs none of it.`}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={openChannelSetup}>
              {t('studio:studioGate.createYourChannel')}
            </Button>
            <Button size="sm" variant="text" onClick={() => openAuth('login')}>
              {t('studio:studioGate.switchAccount')}
            </Button>
          </div>
        }
      />
    );
  }

  if (requireChannel && !user.channel && !profileLoaded) {
    return <PageLoading label={t('loading.loadingYourChannel')} />;
  }

  if (requireChannel && !user.channel) {
    return (
      <PageGate
        page={embedded ? null : 'Studio'}
        icon={<LayoutDashboard size={40} className="opacity-40" />}
        title={t('studio:studioGate.artistChannelRequired')}
        description={t('studio:studioGateLabels.signedInAsUsernameBut', {
          username: user.username,
        })}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={openChannelSetup}>
              {t('studio:studioGate.createChannel')}
            </Button>
          </div>
        }
      />
    );
  }

  return <>{children}</>;
}
