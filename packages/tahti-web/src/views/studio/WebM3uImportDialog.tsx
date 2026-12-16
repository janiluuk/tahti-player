import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Dialog,
  FilePicker,
  InlineError,
  Input,
} from '@tahti-player/ui';

import {
  addStudioCollectionItem,
  createStudioCollection,
  fetchStudioSounds,
} from '../../api/studio';
import type { StudioCollection } from '../../api/studio-types';
import {
  matchM3uEntries,
  parseM3uPlaylist,
  type M3uMatchResult,
} from '../../lib/m3uPlaylistImport';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onImported: (collection: StudioCollection) => void;
};

export function WebM3uImportDialog({ isOpen, onClose, onImported }: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [result, setResult] = useState<M3uMatchResult | null>(null);
  const [busy, setBusy] = useState<'parse' | 'import' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setFile(null);
    setName('');
    setResult(null);
    setBusy(null);
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFiles = async (files: readonly File[]) => {
    const picked = files[0] ?? null;
    setFile(picked);
    setError(null);
    setResult(null);
    if (!picked) {
      return;
    }
    setBusy('parse');
    try {
      const text = await picked.text();
      const parsed = parseM3uPlaylist(text, picked.name);
      setName(parsed.suggestedName || t('studio:m3uImport.defaultName'));
      if (parsed.entries.length === 0) {
        setError(t('studio:m3uImport.noTracksFound'));
        return;
      }
      const sounds = await fetchStudioSounds();
      const matched = matchM3uEntries(parsed.entries, sounds.data);
      setResult(matched);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const handleImport = async () => {
    if (!result || result.matched.length === 0 || !name.trim()) {
      return;
    }
    setBusy('import');
    setError(null);
    try {
      const created = await createStudioCollection({
        name: name.trim(),
        style: 'PLAYLIST',
        isPublic: false,
      });
      if (!created.ok) {
        setError(created.error);
        return;
      }
      let added = 0;
      for (const { sound } of result.matched) {
        const res = await addStudioCollectionItem(created.data.slug, {
          soundId: sound.id,
        });
        if (res.ok) {
          added += 1;
        }
      }
      toast.success(
        t('studio:m3uImport.importedToast', {
          name: created.data.name,
          count: added,
        }),
      );
      onImported(created.data);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const total = result ? result.matched.length + result.unmatched.length : 0;

  return (
    <Dialog.Root isOpen={isOpen} onClose={handleClose}>
      <Dialog.Title>{t('studio:m3uImport.title')}</Dialog.Title>
      <Dialog.Description>
        {t('studio:m3uImport.description')}
      </Dialog.Description>
      <div className="flex flex-col gap-3">
        <FilePicker
          labels={{
            title: t('studio:m3uImport.pickerTitle'),
            description: t('studio:m3uImport.pickerDescription'),
            browse: file
              ? t('studio:m3uImport.chooseAnother')
              : t('studio:m3uImport.chooseFile'),
          }}
          accept=".m3u,.m3u8,audio/x-mpegurl,application/vnd.apple.mpegurl"
          selectedFiles={file ? [file] : []}
          disabled={busy !== null}
          onFiles={(files) => void handleFiles(files)}
        />

        {result ? (
          <>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">
                {t('studio:m3uImport.playlistName')}
              </span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={busy !== null}
              />
            </label>

            <p className="text-foreground-secondary text-xs">
              {t('studio:m3uImport.summary', {
                matched: result.matched.length,
                total,
              })}
              {result.unmatched.length > 0
                ? ` · ${t('studio:m3uImport.unmatchedCount', { count: result.unmatched.length })}`
                : ''}
            </p>

            {result.matched.length === 0 ? (
              <InlineError>{t('studio:m3uImport.noneMatched')}</InlineError>
            ) : null}

            <ul className="border-border max-h-48 space-y-1 overflow-y-auto rounded-md border p-2 text-xs">
              {result.matched.map(({ sound }) => (
                <li
                  key={sound.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{sound.title}</span>
                  <Badge variant="pill" color="green">
                    {t('studio:m3uImport.matchedBadge')}
                  </Badge>
                </li>
              ))}
              {result.unmatched.map((entry, idx) => (
                <li
                  key={`${entry.rawLine}-${idx}`}
                  className="text-foreground-secondary flex items-center justify-between gap-2"
                >
                  <span className="truncate">{entry.title}</span>
                  <Badge variant="pill" color="secondary">
                    {t('studio:m3uImport.unmatchedBadge')}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {error ? <InlineError>{error}</InlineError> : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleClose}
            disabled={busy === 'import'}
          >
            {t('actions.cancel')}
          </Button>
          <Button
            size="sm"
            onClick={() => void handleImport()}
            disabled={
              busy !== null ||
              !result ||
              result.matched.length === 0 ||
              !name.trim()
            }
          >
            {busy === 'import'
              ? t('studio:m3uImport.importing')
              : t('studio:m3uImport.importButton')}
          </Button>
        </div>
      </div>
    </Dialog.Root>
  );
}
