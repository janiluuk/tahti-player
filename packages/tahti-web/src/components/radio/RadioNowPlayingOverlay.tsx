import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { useFadeGhost } from '../../lib/useFadeGhost';

export type RadioOverlayItem = {
  title: string;
  subtitle: string;
  artworkUrl?: string | null;
};

/** What is on Tahti Radio right now, as white type on a soft translucent
 * panel so it stays readable over any visualizer frame. When the track
 * changes the old title and artist float away while the new ones rise in. Adds a
 * "Next:" line when the next track or show is known. */
export function RadioNowPlayingOverlay({
  label,
  current,
  next,
  onCurrentInfo,
}: {
  label: string;
  current: RadioOverlayItem | null;
  next: RadioOverlayItem | null;
  onCurrentInfo?: () => void;
}) {
  const { t } = useTranslation('web');
  const ghostCurrent = useFadeGhost(current, 480);
  const ghostNext = useFadeGhost(next, 480);
  return (
    <div
      className="flex w-[min(32rem,100%)] min-w-0 flex-col gap-1.5 rounded-lg bg-black/30 px-3 py-2 text-white backdrop-blur-sm [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]"
      data-testid="radio-now-playing-overlay"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.2em] text-white/90 uppercase">
            <span
              aria-hidden
              className="bg-accent-green size-2 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
            />
            {label}
          </span>
          <div className="relative">
            {ghostCurrent ? (
              <div
                aria-hidden
                className="tahti-radio-ghost-text absolute inset-0 min-w-0"
              >
                <div
                  data-text={ghostCurrent.title}
                  className="tahti-radio-ghost-line font-display truncate text-xl font-semibold tracking-tight text-white sm:text-2xl"
                />
                <div
                  data-text={ghostCurrent.subtitle}
                  className="tahti-radio-ghost-line truncate text-sm text-white/80"
                />
              </div>
            ) : null}
            <div
              key={`${current?.title ?? ''}\u0000${current?.subtitle ?? ''}`}
              className="tahti-radio-now-playing-change min-w-0"
              data-testid="radio-now-playing-current"
            >
              {current && onCurrentInfo ? (
                <Button
                  type="button"
                  variant="text"
                  size="flexible"
                  onClick={onCurrentInfo}
                  className="font-display block max-w-full truncate p-0 text-xl font-semibold tracking-tight text-white underline-offset-4 hover:underline sm:text-2xl"
                >
                  {current.title}
                </Button>
              ) : (
                <div className="font-display truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  {current?.title ?? t('broadcastControls.rotation247')}
                </div>
              )}
              <div className="truncate text-sm text-white/80">
                {current?.subtitle ?? 'Tahti Radio'}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="relative empty:hidden">
        {ghostNext ? (
          <p
            aria-hidden
            data-text={`${t('radio.nextLine')} ${ghostNext.title} - ${ghostNext.subtitle}`}
            className="tahti-radio-ghost-text tahti-radio-ghost-line absolute inset-0 truncate text-xs text-white/80"
          />
        ) : null}
        {next ? (
          <p
            key={`${next.title}\u0000${next.subtitle}`}
            className="tahti-radio-now-playing-change truncate text-xs text-white/80"
            data-testid="radio-now-playing-next"
          >
            <span className="font-semibold text-white">
              {t('radio.nextLine')}
            </span>{' '}
            {next.title} - {next.subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}
