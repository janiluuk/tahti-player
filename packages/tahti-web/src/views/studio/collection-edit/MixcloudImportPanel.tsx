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
  addMixcloudCloudcast,
  fetchMixcloudProfileCloudcasts,
  fetchMyMixcloudCloudcasts,
  mixcloudCoverUrl,
  searchMixcloud,
  type MixcloudCloudcast,
} from '../../../api/sources/mixcloud';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { toastWithUndo } from '../../../lib/undoToast';
import { studioT } from '../../../lib/webT';

type Mode = 'search' | 'mine' | 'profile';

function modes(t: TFunction<['web', 'studio']>) {
  return [
    { id: 'search', label: t('studio:mixcloudImportPanel.searchMixcloud') },
    { id: 'mine', label: t('studio:mixcloudImportPanel.yourMixes') },
    { id: 'profile', label: t('studio:mixcloudImportPanel.byProfileUrl') },
  ] as const;
}

function formatDuration(sec: number): string {
  const minutes = Math.floor(Math.max(0, sec) / 60);
  return minutes >= 60
    ? `${Math.floor(minutes / 60)} h ${minutes % 60} min`
    : `${minutes} min`;
}

export function MixcloudImportPanel({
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
  const [results, setResults] = useState<MixcloudCloudcast[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [addingUrl, setAddingUrl] = useState<string | null>(null);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());

  const load = async (next: Mode, value: string) => {
    if (next !== 'mine' && !value.trim()) {
      return;
    }
    setBusy(true);
    const res =
      next === 'mine'
        ? await fetchMyMixcloudCloudcasts()
        : next === 'profile'
          ? await fetchMixcloudProfileCloudcasts(value.trim())
          : await searchMixcloud(value.trim());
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

  const add = async (cloudcast: MixcloudCloudcast) => {
    setAddingUrl(cloudcast.url);
    const res = await addMixcloudCloudcast(collectionId, cloudcast.url);
    setAddingUrl(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setAdded((current) => new Set(current).add(cloudcast.url));
    onAdded();
    toastWithUndo(
      studioT()('studio:collectionEdit30j.added', { name: cloudcast.title }),
      {
        undo: () => onUndoAdd(res.data.soundId),
        undoneMessage: studioT()('studio:collectionEdit30j.removed', {
          name: cloudcast.title,
        }),
        onUndone: () =>
          setAdded((current) => {
            const next = new Set(current);
            next.delete(cloudcast.url);
            return next;
          }),
      },
    );
  };

  return (
    <StudioPanel
      title={t('studio:mixcloudImport.addFromMixcloud')}
      description={t('studio:mixcloudImport.cloudcastsAreEmbeddedFromMixcloud')}
    >
      <div className="flex flex-col gap-3">
        <SegmentedControl
          aria-label={t('studio:mixcloudImport.mixcloudSource')}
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
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={
                mode === 'profile'
                  ? t('studio:mixcloudImportPanelStates.mixcloudProfileUrl')
                  : t('studio:mixcloudImportPanelStates.searchMixcloud')
              }
              placeholder={
                mode === 'profile'
                  ? 'https://www.mixcloud.com/artist/'
                  : t('studio:studioStringsBatch37.searchCloudcasts')
              }
            />
            <Button type="submit" disabled={busy || !query.trim()}>
              {busy
                ? t('studio:mixcloudImportPanelStates.looking')
                : t('studio:mixcloudImportPanelStates.find')}
            </Button>
          </form>
        ) : null}
        {results === null ? null : results.length === 0 ? (
          <PageEmpty
            title={
              mode === 'mine'
                ? t('studio:mixcloudImportPanelStates.noMixesFoundAddYour')
                : t('studio:mixcloudImportPanelStates.noCloudcastsFound')
            }
          />
        ) : (
          <ul
            aria-label={t('studio:mixcloudImport.mixcloudCloudcasts')}
            className="flex flex-col gap-2"
          >
            {results.map((cloudcast) => (
              <li
                key={cloudcast.url}
                className="flex items-center gap-3 text-sm"
              >
                <MediaArtwork
                  size="thumb"
                  src={
                    cloudcast.coverUrl
                      ? mixcloudCoverUrl(cloudcast.coverUrl)
                      : null
                  }
                  alt=""
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{cloudcast.title}</p>
                  <p className="text-foreground-secondary truncate text-xs">
                    {cloudcast.displayName || cloudcast.username} ·{' '}
                    {formatDuration(cloudcast.durationSec)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={
                    addingUrl === cloudcast.url || added.has(cloudcast.url)
                  }
                  onClick={() => void add(cloudcast)}
                >
                  <PlusIcon size={15} aria-hidden className="mr-1" />
                  {added.has(cloudcast.url)
                    ? 'Added'
                    : addingUrl === cloudcast.url
                      ? t('studio:mixcloudImportPanelStates.adding')
                      : t('studio:mixcloudImportPanelStates.add')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </StudioPanel>
  );
}
