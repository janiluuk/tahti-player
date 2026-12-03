import { Link } from '@tanstack/react-router';
import { CheckIcon, RadioIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { EditIconButton, Loader } from '@tahti-player/ui';

import type { RecentBroadcast } from '../../../api/broadcast';
import { ListingDate } from '../../../components/ListingDate';
import { relativeDate } from '../../../lib/relativeDate';
import { webT } from '../../../lib/webT';
import { formatDuration, isPublished } from './helpers';

/** Library row treatment — thumbnail
 * box, title, subtitle, status badge, and an edit action — reused here
 * rather than a new listing widget. Recordings carry no artwork/waveform
 * data, so the thumbnail is always the placeholder icon. */
export function RecordingRow({
  show,
  index,
  onEdit,
}: {
  show: RecentBroadcast;
  index: number;
  onEdit: (soundId: string) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const title =
    show.title ||
    show.soundTitle ||
    webT()('a11yNamed.show', { name: relativeDate(show.startedAt) });
  const published = isPublished(show);
  const processing = !show.soundId;

  return (
    <li
      className={`flex flex-wrap items-center gap-3 border-l-4 p-3 transition-colors ${
        published
          ? `border-l-transparent ${index % 2 === 0 ? 'bg-background-secondary/55' : 'bg-background'}`
          : 'border-l-primary bg-primary/10'
      }`}
    >
      <div className="border-border bg-background-secondary flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
        <RadioIcon
          size={18}
          aria-hidden
          className="text-foreground-secondary"
        />
      </div>
      <div className="min-w-0 flex-1 basis-28">
        {show.soundId ? (
          <Link
            to="/studio/sounds/$id"
            params={{ id: show.soundId }}
            className="block truncate font-semibold hover:underline"
          >
            {title}
          </Link>
        ) : (
          <span className="block truncate font-semibold">{title}</span>
        )}
        <p className="text-foreground-secondary text-xs break-words">
          <ListingDate value={show.startedAt} />
          {show.durationSec ? ` · ${formatDuration(show.durationSec)}` : ''}
          {show.source
            ? ` · ${show.source.toLowerCase().replace('_', ' ')}`
            : ''}
        </p>
        <span
          className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide uppercase ${
            published ? 'text-accent-green-strong' : 'text-foreground'
          }`}
        >
          {published && <CheckIcon size={11} aria-hidden />}
          {processing && <Loader size="xs" shape="circle" />}
          {published
            ? t('studio:recordingRowStates.published')
            : processing
              ? t('studio:recordingRowStates.processing')
              : t('studio:recordingRowStates.draft')}
        </span>
        {processing ? (
          <p className="text-foreground-secondary mt-0.5 text-xs">
            {t('studio:recordingRow.stillBeingSavedToYour')}
          </p>
        ) : null}
      </div>
      {show.soundId ? (
        <EditIconButton
          variant="text"
          label={t('studio:recordingRowLabels.editTitle', { title })}
          onClick={() => onEdit(show.soundId!)}
        />
      ) : null}
    </li>
  );
}
