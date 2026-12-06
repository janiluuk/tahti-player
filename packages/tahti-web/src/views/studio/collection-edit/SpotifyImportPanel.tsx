import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  Input,
  MediaArtwork,
  SegmentedControl,
} from '@tahti-player/ui';

import {
  addSpotifyTrack,
  fetchMySpotifyTracks,
  fetchSpotifyArtistTracks,
  searchSpotify,
  spotifyCoverUrl,
  type SpotifyTrack,
} from '../../../api/sources/spotify-collection';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { toastWithUndo } from '../../../lib/undoToast';
import { studioT } from '../../../lib/webT';

type Mode = 'search' | 'mine' | 'artist';

function modes(t: TFunction<['web', 'studio']>) {
  return [
    { id: 'search', label: t('studio:spotifyImportPanelMore.searchSpotify') },
    { id: 'mine', label: t('studio:spotifyImportPanelMore.yourTracks') },
    { id: 'artist', label: t('studio:spotifyImportPanelMore.byArtistLink') },
  ] as const;
}

function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function SpotifyImportPanel({
  collectionId,
  onAdded,
  onUndoAdd,
}: {
  collectionId: string;
  onAdded: () => void;
  onUndoAdd: (
    soundId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [mode, setMode] = useState<Mode>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SpotifyTrack[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [addingUri, setAddingUri] = useState<string | null>(null);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());

  const load = async (next: Mode, value: string) => {
    if (next !== 'mine' && !value.trim()) {
      return;
    }
    setBusy(true);
    const res =
      next === 'mine'
        ? await fetchMySpotifyTracks()
        : next === 'artist'
          ? await fetchSpotifyArtistTracks(value.trim())
          : await searchSpotify(value.trim());
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error);
      setResults([]);
      return;
    }
    setResults(res.data);
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setResults(null);
    setQuery('');
    if (next === 'mine') {
      void load('mine', '');
    }
  };

  const add = async (track: SpotifyTrack) => {
    setAddingUri(track.uri);
    const res = await addSpotifyTrack(collectionId, track.uri);
    setAddingUri(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setAdded((current) => new Set(current).add(track.uri));
    onAdded();
    toastWithUndo(
      studioT()('studio:collectionEdit30j.added', { name: track.title }),
      {
        undo: () => onUndoAdd(res.data.soundId),
        undoneMessage: studioT()('studio:collectionEdit30j.removed', {
          name: track.title,
        }),
        onUndone: () =>
          setAdded((current) => {
            const next = new Set(current);
            next.delete(track.uri);
            return next;
          }),
      },
    );
  };

  return (
    <StudioPanel
      title={t('studio:spotifyImportPanel.addFromSpotify')}
      description={t('studio:spotifyImportPanel.tracksAreEmbeddedFromSpotify')}
    >
      <div className="flex flex-col gap-3">
        <SegmentedControl
          aria-label={t('studio:spotifyImportPanel.spotifySource')}
          options={modes(t)}
          value={mode}
          onChange={switchMode}
          className="w-fit flex-wrap"
        />
        {mode !== 'mine' ? (
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void load(mode, query);
            }}
          >
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="flex-1"
              type={mode === 'artist' ? undefined : 'search'}
              enterKeyHint={mode === 'artist' ? undefined : 'search'}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={
                mode === 'artist'
                  ? t('studio:spotifyImportPanelStates.spotifyArtistLink')
                  : t('studio:spotifyImportPanelStates.searchSpotify')
              }
              placeholder={
                mode === 'artist'
                  ? 'https://open.spotify.com/artist/…'
                  : t('studio:studioStringsBatch37.searchTracks')
              }
            />
            <Button type="submit" disabled={busy || !query.trim()}>
              {busy
                ? t('studio:spotifyImportPanelStates.looking')
                : t('studio:spotifyImportPanelStates.find')}
            </Button>
          </form>
        ) : null}
        {results === null ? null : results.length === 0 ? (
          <PageEmpty
            title={t('studio:empties.noTracksFound')}
            description={
              mode === 'mine'
                ? 'Link your Spotify artist profile in Add-ons → Spotify first.'
                : undefined
            }
          />
        ) : (
          <ul
            aria-label={t('studio:spotifyImportPanel.spotifyTracks')}
            className="flex flex-col gap-2"
          >
            {results.map((track) => (
              <li key={track.uri} className="flex items-center gap-3 text-sm">
                <MediaArtwork
                  size="thumb"
                  src={track.coverUrl ? spotifyCoverUrl(track.coverUrl) : null}
                  alt=""
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{track.title}</p>
                  <p className="text-foreground-secondary truncate text-xs">
                    {track.artists.join(', ')} ·{' '}
                    {formatDuration(track.durationSec)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={addingUri === track.uri || added.has(track.uri)}
                  onClick={() => void add(track)}
                >
                  <PlusIcon size={15} aria-hidden className="mr-1" />
                  {added.has(track.uri)
                    ? 'Added'
                    : addingUri === track.uri
                      ? t('studio:spotifyImportPanelStates.adding')
                      : t('studio:spotifyImportPanelStates.add')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudioPanel>
  );
}
