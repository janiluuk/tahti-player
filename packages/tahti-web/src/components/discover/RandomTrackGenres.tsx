import {
  ArrowLeftRightIcon,
  ShuffleIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, Dialog, FilterChips } from '@tahti-player/ui';

import { ALL_FILTER_ID, allOrSpecific } from '../../lib/allOrSpecific';
import { PRESET_GENRES } from '../../lib/genres';

function genreItems(t: TFunction<['web', 'listen']>) {
  return [
    {
      id: ALL_FILTER_ID,
      label: t('listen:listenAdminStringsBatch37.allGenres'),
    },
    ...PRESET_GENRES.map((genre) => ({ id: genre, label: genre })),
  ];
}

/** The random-track widget's genre pills, genre dialog, reverse toggle and
 * re-roll. */
export function RandomTrackGenres({
  genres,
  onChange,
  reverse = false,
  onReverseChange,
  onShuffle,
  shuffleDisabled = false,
}: {
  genres: string[];
  onChange: (genres: string[]) => void;
  reverse?: boolean;
  onReverseChange?: (reverse: boolean) => void;
  onShuffle: () => void;
  shuffleDisabled?: boolean;
}) {
  const { t } = useTranslation(['web', 'listen', 'discover']);
  const [open, setOpen] = useState(false);
  // Reverse needs a picked genre to leave out; with none it is not offered.
  const reverseAvailable = genres.length > 0 && Boolean(onReverseChange);
  return (
    <div className="flex items-start justify-between gap-2">
      <ul
        className="flex min-w-0 flex-wrap gap-1"
        aria-label={t('discover:randomGenres.randomTrackGenres')}
      >
        {(genres.length > 0
          ? genres
          : [t('listen:listenAdminStringsBatch37.allGenres')]
        ).map((genre) => (
          <li key={genre} className="list-none">
            <Badge variant="pill">{genre}</Badge>
          </li>
        ))}
      </ul>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="icon-sm"
          variant="text"
          aria-label={t('discover:randomGenres.chooseGenres')}
          title={t('discover:randomGenres.chooseGenres')}
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontalIcon size={14} aria-hidden />
        </Button>
        {onReverseChange ? (
          <Button
            size="icon-sm"
            variant="text"
            aria-label={t('discover:randomGenres.reverseGenres')}
            aria-pressed={reverse && reverseAvailable}
            title={t('discover:randomGenres.reverseGenresHint')}
            disabled={!reverseAvailable}
            className={
              reverse && reverseAvailable ? 'text-accent-red-strong' : undefined
            }
            onClick={() => onReverseChange(!reverse)}
          >
            <ArrowLeftRightIcon size={14} aria-hidden />
          </Button>
        ) : null}
        <Button
          size="icon-sm"
          variant="text"
          aria-label={t('discover:randomGenres.anotherRandomTrack')}
          title={t('discover:randomGenres.anotherRandomTrack')}
          disabled={shuffleDisabled}
          onClick={onShuffle}
        >
          <ShuffleIcon size={14} aria-hidden />
        </Button>
      </div>
      <Dialog.Root isOpen={open} onClose={() => setOpen(false)}>
        <Dialog.Title>
          {t('discover:randomGenres.randomTrackGenres')}
        </Dialog.Title>
        <Dialog.Description>
          {t('discover:randomGenres.pickTheGenresToDraw')}
        </Dialog.Description>
        <FilterChips
          className="mt-4"
          aria-label={t('discover:randomGenres.genres')}
          multiple
          items={genreItems(t)}
          selected={genres.length > 0 ? genres : [ALL_FILTER_ID]}
          onChange={(selected) => onChange(allOrSpecific(selected, genres))}
        />
        <Dialog.Actions>
          <Dialog.Close>{t('discover:randomGenres.done')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </div>
  );
}
