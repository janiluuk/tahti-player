import { RadioIcon, UploadCloudIcon, UserIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink } from '@tahti-player/ui';

import type { StudioHomeState } from './useStudioHome';

function Step({
  index,
  icon,
  title,
  description,
  action,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3">
      <span
        aria-hidden
        className="bg-background-secondary text-foreground-secondary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      >
        {index}
      </span>
      <span className="text-foreground-secondary shrink-0" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-foreground-secondary text-xs">{description}</div>
      </div>
      {action}
    </li>
  );
}

/** Top of Studio home until the artist has a first track: upload, then
 * profile, then go live. */
export function FirstRunCard({ state }: { state: StudioHomeState }) {
  const { t } = useTranslation(['web', 'studio']);
  if (!state.hasNoTracks) {
    return null;
  }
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
          icon={<UploadCloudIcon size={18} />}
          title={t('studio:studioFirstRun.uploadTitle')}
          description={t('studio:studioFirstRun.uploadDescription')}
          action={
            <ButtonLink to="/studio/upload" size="sm">
              {t('studio:studioFirstRun.uploadAction')}
            </ButtonLink>
          }
        />
        <Step
          index={2}
          icon={<UserIcon size={18} />}
          title={t('studio:studioFirstRun.profileTitle')}
          description={t('studio:studioFirstRun.profileDescription')}
          action={
            <ButtonLink to="/studio/profile" size="sm" variant="tertiary">
              {t('studio:studioFirstRun.profileAction')}
            </ButtonLink>
          }
        />
        <Step
          index={3}
          icon={<RadioIcon size={18} />}
          title={t('studio:studioFirstRun.goLiveTitle')}
          description={t('studio:studioFirstRun.goLiveDescription')}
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
