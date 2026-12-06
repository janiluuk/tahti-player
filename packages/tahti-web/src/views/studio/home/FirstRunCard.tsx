import { CheckIcon, RadioIcon, UploadCloudIcon, UserIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink } from '@tahti-player/ui';

import {
  firstRunChecklist,
  showFirstRunCard,
} from '../../../lib/firstRunLanding';
import type { StudioHomeState } from './useStudioHome';

function Step({
  index,
  icon,
  title,
  description,
  action,
  complete,
  doneLabel,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
  complete: boolean;
  doneLabel: string;
}) {
  return (
    <li
      className="flex flex-wrap items-center gap-3"
      data-complete={complete || undefined}
    >
      <span
        aria-hidden
        className={
          complete
            ? 'bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-full'
            : 'bg-background-secondary text-foreground-secondary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold'
        }
      >
        {complete ? <CheckIcon size={16} /> : index}
      </span>
      <span className="text-foreground-secondary shrink-0" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-foreground-secondary text-xs">{description}</div>
      </div>
      {complete ? (
        <span
          className="text-foreground-secondary text-xs font-medium"
          data-testid="first-run-step-done"
        >
          {doneLabel}
        </span>
      ) : (
        action
      )}
    </li>
  );
}

export function FirstRunCard({ state }: { state: StudioHomeState }) {
  const { t } = useTranslation(['web', 'studio']);
  const checklist = firstRunChecklist({
    avatarUrl: state.user?.avatarUrl,
    soundCount: state.counts.sounds,
    goneLiveAt: state.channel?.goneLiveAt,
    recentBroadcastCount: state.recentBroadcasts.length,
  });
  if (!showFirstRunCard(checklist, state.discographyLoaded)) {
    return null;
  }
  const doneLabel = t('studio:studioFirstRun.done');
  return (
    <section
      aria-labelledby="studio-first-run-title"
      data-testid="studio-first-run"
      className="border-border flex flex-col gap-4 rounded-xl border p-4"
    >
      <div>
        <h2 id="studio-first-run-title" className="text-lg font-bold">
          {t('studio:studioFirstRun.title')}
        </h2>
        <p className="text-foreground-secondary text-sm">
          {t('studio:studioFirstRun.description')}
        </p>
      </div>
      <ol className="flex flex-col gap-3">
        <Step
          index={1}
          icon={<UserIcon size={18} />}
          title={t('studio:studioFirstRun.profileTitle')}
          description={t('studio:studioFirstRun.profileDescription')}
          complete={checklist.hasProfile}
          doneLabel={doneLabel}
          action={
            <ButtonLink to="/studio/profile" size="sm">
              {t('studio:studioFirstRun.profileAction')}
            </ButtonLink>
          }
        />
        <Step
          index={2}
          icon={<UploadCloudIcon size={18} />}
          title={t('studio:studioFirstRun.uploadTitle')}
          description={t('studio:studioFirstRun.uploadDescription')}
          complete={checklist.hasFirstTrack}
          doneLabel={doneLabel}
          action={
            <ButtonLink
              to="/studio/upload"
              size="sm"
              variant={checklist.hasProfile ? undefined : 'tertiary'}
            >
              {t('studio:studioFirstRun.uploadAction')}
            </ButtonLink>
          }
        />
        <Step
          index={3}
          icon={<RadioIcon size={18} />}
          title={t('studio:studioFirstRun.goLiveTitle')}
          description={t('studio:studioFirstRun.goLiveDescription')}
          complete={checklist.hasGoneLive}
          doneLabel={doneLabel}
          action={
            <ButtonLink to="/studio/go-live" size="sm" variant="tertiary">
              {t('studio:studioFirstRun.goLiveAction')}
            </ButtonLink>
          }
        />
      </ol>
    </section>
  );
}
