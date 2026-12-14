import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input } from '@tahti-player/ui';

import {
  addTrackToCollaborativePlaylist,
  removeOwnCollaborativeAdd,
  type CatalogTrack,
} from '../api/catalog-search';
import { toastWithUndo } from '../lib/undoToast';
import { useAuthStore } from '../stores/authStore';
import { CatalogTrackSearch } from './CatalogTrackSearch';
import { Eyebrow } from './tahti/Eyebrow';

/** Search first, then the optional note for the chosen track, then Add. */
export function CollaborativePlaylistAdd({
  slug,
  existingSoundIds,
  onAdded,
}: {
  slug: string;
  existingSoundIds: readonly string[];
  onAdded: () => void;
}) {
  const { t } = useTranslation(['web', 'community']);
  const signedIn = Boolean(useAuthStore((state) => state.user));
  const [picked, setPicked] = useState<CatalogTrack | null>(null);
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!picked) {
      return;
    }
    const track = picked;
    setAdding(true);
    const result = await addTrackToCollaborativePlaylist(slug, track.id, note);
    setAdding(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const { itemId } = result;
    if (itemId) {
      toastWithUndo(t('toasts.addedNamed', { title: track.title }), {
        undo: () => removeOwnCollaborativeAdd(slug, itemId),
        undoneMessage: t('toasts.removedNamed', { title: track.title }),
        onUndone: () => onAdded(),
      });
    } else {
      toast.success(t('toasts.addedNamed', { title: track.title }));
    }
    setPicked(null);
    setNote('');
    onAdded();
  };

  return (
    <section
      aria-label={t('community:collaborativePlaylist.title')}
      className="flex flex-col gap-2"
    >
      <h2>
        <Eyebrow>{t('community:collaborativePlaylist.title')}</Eyebrow>
      </h2>
      {signedIn ? (
        <>
          <p className="text-foreground-secondary text-xs">
            {t('community:collaborativePlaylist.signedInHint')}
          </p>
          <CatalogTrackSearch
            pick
            excludeIds={existingSoundIds}
            onAdd={async (track) => {
              setPicked(track);
              return true;
            }}
          />
          {picked ? (
            <form
              className="border-border bg-background flex flex-col gap-2 rounded-md border p-3"
              onSubmit={(event) => void add(event)}
              data-testid="collaborative-add-picked"
            >
              <p className="min-w-0 truncate text-sm font-medium">
                {picked.title}
                <span className="text-foreground-secondary font-normal">
                  {' '}
                  · {picked.artistName}
                </span>
              </p>
              <Input
                label={t('community:collaborativePlaylist.noteLabel')}
                value={note}
                maxLength={200}
                placeholder={t(
                  'community:collaborativePlaylist.notePlaceholder',
                )}
                onChange={(event) => setNote(event.target.value)}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="text"
                  onClick={() => {
                    setPicked(null);
                    setNote('');
                  }}
                >
                  {t('actions.cancel')}
                </Button>
                <Button type="submit" size="sm" disabled={adding}>
                  {adding
                    ? t('catalogTrackSearchStates.adding')
                    : t('actions.addToPlaylist')}
                </Button>
              </div>
            </form>
          ) : null}
        </>
      ) : (
        <p className="text-foreground-secondary text-sm">
          <Link to="/login" className="underline">
            {t('actions.signIn')}
          </Link>{' '}
          {t('community:collaborativePlaylist.signInPrompt')}
        </p>
      )}
    </section>
  );
}
