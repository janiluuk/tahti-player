import { useTranslation } from '@tahti-player/i18n';
import { SectionTitle } from '@tahti-player/ui';

type Props = {
  displayName: string;
  bio?: string | null;
};

const PLACEHOLDER_TRACK_TITLE_KEYS = [
  'channel:previewTracksPlaceholderBatch34.latestRelease',
  'channel:previewTracksPlaceholderBatch34.liveSession',
  'channel:previewTracksPlaceholderBatch34.featuredTrack',
] as const;

/** Static tracks + bio preview shown below the live-editable header/player
 * in the designer's page-preview column. Never real data — placeholder
 * copy only, matching the public channel page's structure. */
export function PreviewTracksPlaceholder({ displayName, bio }: Props) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <section>
        <SectionTitle
          title={t('channel:previewTracksPlaceholder.tracks')}
          className="mb-3"
        />
        <div className="border-border divide-border divide-y overflow-hidden rounded-lg border">
          {PLACEHOLDER_TRACK_TITLE_KEYS.map((titleKey, index) => (
            <div key={titleKey} className="flex items-center gap-3 px-3 py-3">
              <span className="bg-primary/15 text-primary-strong flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-bold">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">
                  {t(titleKey)}
                </div>
                <div className="text-foreground-secondary text-xs">
                  {displayName}
                </div>
              </div>
              <span className="text-foreground-secondary text-xs">
                {t('channel:previewTracksPlaceholder.preview')}
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="border-border rounded-lg border p-4">
        <h2 className="text-sm font-bold">
          {t('channel:previewTracksPlaceholderBatch34.aboutName', {
            name: displayName,
          })}
        </h2>
        <p className="text-foreground-secondary mt-1 line-clamp-2 text-sm">
          {bio || t('channel:previewTracksPlaceholderBatch34.bioPlaceholder')}
        </p>
      </section>
    </div>
  );
}
