import { FolderOpenIcon, PlusIcon, XIcon } from 'lucide-react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import {
  Alert,
  Button,
  CopyButton,
  Dialog,
  InlineError,
  Input,
  Loader,
  Meter,
  Tooltip,
} from '@tahti-player/ui';

import { formatNumber } from '../../lib/locale';
import type {
  NativeItunesImport,
  NativeItunesImportProgress,
  NativeItunesImportResult,
  NativeItunesPreview,
  NativeItunesUnresolved,
  NativeItunesUnresolvedReason,
} from '../../lib/nativeLibrary';
import { libraryT } from '../../lib/webT';
import { useItunesImport } from './useItunesImport';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  itunesImport: NativeItunesImport;
  /** Asks for a folder; `null` if cancelled. */
  pickFolder: () => Promise<string | null>;
  /** Called after the catalog changed, so the library list refreshes. */
  onImported: () => void;
  /** Wording for another source (Rekordbox, Traktor, Serato); iTunes when omitted. */
  copy?: ImportDialogCopy;
};

export type ImportDialogCopy = {
  title: string;
  description: string;
  choose: string;
  chooseAnother: string;
  /** Second picker for a folder of playlist files. */
  chooseFolder?: string;
};

const n = (value: number) => formatNumber(value);

function Counts({ rows }: { rows: Array<[string, number]> }) {
  const shown = rows.filter(([, value]) => value > 0);
  if (!shown.length) {
    return null;
  }
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
      {shown.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-foreground-secondary">{label}</dt>
          <dd className="text-right tabular-nums">{n(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

const REASONS = [
  ['missing', 'library:itunesImportDialogBatch30.fileNotFound'],
  ['unsupported', 'library:itunesImportDialogBatch30.formatNotSupported'],
  ['notLocal', 'library:itunesImportDialogBatch30.notALocalFile'],
] as const satisfies ReadonlyArray<
  readonly [NativeItunesUnresolvedReason, ParseKeys<['web', 'library']>]
>;

const trackLabel = (track: NativeItunesUnresolved, untitled: string) =>
  [track.name || untitled, track.artist].filter(Boolean).join(' — ');

/** Tab-separated, one track per line, for pasting into a spreadsheet. */
export function unresolvedAsText(tracks: NativeItunesUnresolved[]): string {
  const t = libraryT();
  const label: Record<NativeItunesUnresolvedReason, string> = {
    missing: t(REASONS[0][1]),
    unsupported: t(REASONS[1][1]),
    notLocal: t(REASONS[2][1]),
  };
  return tracks
    .map((track) =>
      [label[track.reason], track.name, track.artist, track.path ?? ''].join(
        '\t',
      ),
    )
    .join('\n');
}

/** Every track the import leaves out, grouped by why, so the user can fix them. */
function UnresolvedList({
  tracks,
  total,
}: {
  tracks: NativeItunesUnresolved[];
  total: number;
}) {
  const { t } = useTranslation(['web', 'library']);
  if (!tracks.length) {
    return null;
  }
  return (
    <section
      className="flex flex-col gap-2"
      aria-label={t('itunesImport.tracksThatWereNotResolved')}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {total > tracks.length
            ? t('library:itunesImportDialogBatch30.notResolvedFirstListed', {
                total: n(total),
                shown: n(tracks.length),
              })
            : t('library:itunesImportDialogBatch30.notResolvedCount', {
                total: n(total),
              })}
        </p>
        <CopyButton
          size="sm"
          variant="text"
          label={t('itunesImport.copyList')}
          text={unresolvedAsText(tracks)}
          toastMessage={t('library:itunesImportDialogBatch30.listCopied')}
        />
      </div>
      <div className="border-border flex max-h-60 flex-col gap-3 overflow-y-auto rounded-md border p-2">
        {REASONS.map(([reason, titleKey]) => {
          const group = tracks.filter((track) => track.reason === reason);
          if (!group.length) {
            return null;
          }
          return (
            <div key={reason} className="flex flex-col gap-1 text-xs">
              <p className="text-foreground-secondary font-medium">
                {t(titleKey)} ({n(group.length)})
              </p>
              <ul className="flex flex-col gap-1">
                {group.map((track, index) => (
                  <li key={`${track.path ?? ''}:${index}`} className="min-w-0">
                    <p className="truncate">
                      {trackLabel(
                        track,
                        t('library:itunesImportDialogBatch30.untitled'),
                      )}
                    </p>
                    {track.path ? (
                      <Tooltip content={track.path} side="top">
                        <p className="text-foreground-secondary truncate">
                          {track.path}
                        </p>
                      </Tooltip>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const STAGES: Record<
  NativeItunesImportProgress['stage'],
  ParseKeys<['web', 'library']>
> = {
  importing: 'library:itunesImportDialogBatch30.stageImporting',
  metadata: 'library:itunesImportDialogBatch30.stageMetadata',
  playlists: 'library:itunesImportDialogBatch30.stagePlaylists',
};

function CommitProgress({
  progress,
}: {
  progress: NativeItunesImportProgress | null;
}) {
  const { t } = useTranslation(['web', 'library']);
  if (!progress) {
    return (
      <p
        className="text-foreground-secondary flex items-center gap-2 py-2 text-sm"
        role="status"
      >
        <Loader size="inline" shape="circle" />
        {t('library:itunesImportDialogBatch30.importingLargeLibraries')}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2 py-2">
      <p
        className="text-foreground-secondary flex items-center gap-2 text-sm"
        role="status"
      >
        <Loader size="inline" shape="circle" />
        {t('library:itunesImportDialogBatch30.stageProgress', {
          stage: t(STAGES[progress.stage]),
          done: n(progress.done),
          total: n(progress.total),
        })}
      </p>
      <Meter
        role="progressbar"
        value={progress.done}
        max={Math.max(progress.total, 1)}
        aria-label={t(STAGES[progress.stage])}
      />
    </div>
  );
}

function PreviewSummary({ preview }: { preview: NativeItunesPreview }) {
  const { t } = useTranslation(['web', 'library']);
  const resolved = preview.tracksInCatalog + preview.tracksToImport;
  const unresolved =
    preview.tracksMissing + preview.tracksUnsupported + preview.tracksNotLocal;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm" role="status">
        {t('library:itunesImportDialogBatch30.tracksFound', {
          count: preview.tracks,
          resolved: n(resolved),
          n: n(preview.tracks),
        })}
        {unresolved
          ? t('library:itunesImportDialogBatch30.previewNotResolvedSuffix', {
              n: n(unresolved),
            })
          : ''}
        ;{' '}
        {t('library:itunesImportDialogBatch30.playlistCount', {
          count: preview.playlists,
          n: n(preview.playlists),
        })}
        .
      </p>
      <Counts
        rows={[
          [
            t('library:itunesImportDialogBatch30.alreadyInLibraryLinked'),
            preview.tracksInCatalog,
          ],
          [
            t('library:itunesImportDialogBatch30.onDiskWillImport'),
            preview.tracksToImport,
          ],
          [
            t('library:itunesImportDialogBatch30.fileNotFound'),
            preview.tracksMissing,
          ],
          [
            t('library:itunesImportDialogBatch30.formatNotSupported'),
            preview.tracksUnsupported,
          ],
          [
            t('library:itunesImportDialogBatch30.notALocalFileStreamOrCloud'),
            preview.tracksNotLocal,
          ],
          [
            t('library:itunesImportDialogBatch30.duplicateEntries'),
            preview.duplicateTracks,
          ],
          [
            t('library:itunesImportDialogBatch30.linkedByEarlierImport'),
            preview.previouslyImported,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistEntries'),
            preview.playlistEntries,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistFolders'),
            preview.playlistFolders,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistsImportedBefore'),
            preview.playlistsAlreadyImported,
          ],
          [t('djImport.cuePointsFound'), preview.cues ?? 0],
        ]}
      />
      <UnresolvedList tracks={preview.unresolved} total={unresolved} />
    </div>
  );
}

function ResultSummary({
  result,
  preview,
}: {
  result: NativeItunesImportResult;
  preview: NativeItunesPreview | null;
}) {
  const { t } = useTranslation(['web', 'library']);
  const unresolved =
    result.tracksMissing +
    result.tracksUnsupported +
    result.tracksNotLocal +
    result.tracksFailed;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm" role="status">
        {t('library:itunesImportDialogBatch30.tracksLinkedOrImported', {
          count: result.tracksLinked + result.tracksImported,
          n: n(result.tracksLinked + result.tracksImported),
        })}
        ,{' '}
        {t('library:itunesImportDialogBatch30.playlistsCreated', {
          count: result.playlistsCreated,
          n: n(result.playlistsCreated),
        })}
        {unresolved
          ? t('library:itunesImportDialogBatch30.resultNotResolvedSuffix', {
              n: n(unresolved),
            })
          : ''}
        .
      </p>
      <Counts
        rows={[
          [
            t('library:itunesImportDialogBatch30.linkedToTracks'),
            result.tracksLinked,
          ],
          [
            t('library:itunesImportDialogBatch30.imported'),
            result.tracksImported,
          ],
          [
            t('library:itunesImportDialogBatch30.couldNotBeImported'),
            result.tracksFailed,
          ],
          [
            t('library:itunesImportDialogBatch30.fileNotFound'),
            result.tracksMissing,
          ],
          [
            t('library:itunesImportDialogBatch30.formatNotSupported'),
            result.tracksUnsupported,
          ],
          [
            t('library:itunesImportDialogBatch30.notALocalFile'),
            result.tracksNotLocal,
          ],
          [
            t('library:itunesImportDialogBatch30.playsAdded'),
            result.playsAdded,
          ],
          [
            t('library:itunesImportDialogBatch30.skipsAdded'),
            result.skipsAdded,
          ],
          [
            t('library:itunesImportDialogBatch30.ratingsApplied'),
            result.ratingsApplied,
          ],
          [
            t('library:itunesImportDialogBatch30.lovedTracksTagged'),
            result.lovedTagged,
          ],
          [
            t('library:itunesImportDialogBatch30.emptyTagsFilled'),
            result.fieldsFilled,
          ],
          [
            t('library:itunesImportDialogBatch30.tagsKeptFromFile'),
            result.fieldsKeptFromFile,
          ],
          [
            t('library:itunesImportDialogBatch30.bpmValuesApplied'),
            result.bpmApplied,
          ],
          [t('djImport.hotCuesStored'), result.cuesStored ?? 0],
          [t('djImport.memoryCuesStored'), result.memoryCuesStored ?? 0],
          [t('djImport.cuesSkipped'), result.cuesSkipped ?? 0],
          [
            t('library:itunesImportDialogBatch30.playlistsRenamed'),
            result.playlistsRenamed,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistsImportedBefore'),
            result.playlistsAlreadyImported,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistEntries'),
            result.playlistEntries,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistEntriesWaiting'),
            result.playlistEntriesUnavailable,
          ],
          [
            t('library:itunesImportDialogBatch30.playlistEntriesLeftOut'),
            result.playlistEntriesSkipped,
          ],
        ]}
      />
      {result.errors.length ? (
        <div className="flex flex-col gap-0.5 text-xs">
          <p className="text-foreground-secondary">
            {t('library:itunesImportDialogBatch30.couldNotBeImportedColon')}
          </p>
          <ul className="flex flex-col gap-0.5">
            {result.errors.map((failure) => (
              <li key={failure.path} className="min-w-0">
                <Tooltip
                  content={`${failure.path}: ${failure.error}`}
                  side="top"
                >
                  <p className="truncate">
                    <span className="text-accent-red-strong">
                      {failure.error}
                    </span>{' '}
                    <span className="text-foreground-secondary">
                      {failure.path}
                    </span>
                  </p>
                </Tooltip>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {preview ? (
        <UnresolvedList
          tracks={preview.unresolved.filter(
            (track) =>
              ({
                missing: result.tracksMissing,
                unsupported: result.tracksUnsupported,
                notLocal: result.tracksNotLocal,
              })[track.reason] > 0,
          )}
          total={
            result.tracksMissing +
            result.tracksUnsupported +
            result.tracksNotLocal
          }
        />
      ) : null}
    </div>
  );
}

/**
 * Imports an iTunes / Music.app library export (`Library.xml`): links its
 * tracks to the catalog by path, imports files that are on disk but not in
 * the library, fills empty tags, adds ratings and play counts and recreates
 * playlists. Audio files are never touched. Folder remaps fix paths when the
 * music has moved since the export.
 */
export function ItunesImportDialog({
  isOpen,
  onClose,
  itunesImport,
  pickFolder,
  onImported,
  copy,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const text = copy ?? {
    title: t('itunesImport.importItunesLibrary'),
    description: t('library:itunesImportText.description'),
    choose: t('itunesImport.chooseLibraryFile'),
    chooseAnother: t('itunesImport.chooseAnotherFile'),
  };
  const state = useItunesImport({
    isOpen,
    itunesImport,
    pickFolder,
    onImported,
  });
  const working = state.phase === 'previewing' || state.phase === 'committing';
  const reviewing = state.phase === 'review' || state.phase === 'previewing';
  const importable = state.preview
    ? state.preview.tracksInCatalog +
      state.preview.tracksToImport +
      state.preview.playlists
    : 0;

  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={() => (state.phase === 'committing' ? undefined : onClose())}
      className="max-w-xl"
    >
      <Dialog.Title>{text.title}</Dialog.Title>
      <Dialog.Description>{text.description}</Dialog.Description>

      {state.error ? <InlineError>{state.error}</InlineError> : null}

      {state.phase === 'pick' ? (
        <div className="flex flex-wrap gap-2 py-2">
          <Button className="gap-1.5" onClick={() => void state.pickFile()}>
            <FolderOpenIcon size={14} aria-hidden />
            {text.choose}
          </Button>
          {text.chooseFolder ? (
            <Button
              variant="secondary"
              className="gap-1.5"
              onClick={() => void state.pickDirectory()}
            >
              <FolderOpenIcon size={14} aria-hidden />
              {text.chooseFolder}
            </Button>
          ) : null}
        </div>
      ) : null}

      {state.sourcePath && state.phase !== 'pick' ? (
        <Tooltip content={state.sourcePath} side="top">
          <p className="text-foreground-secondary truncate text-xs">
            {state.sourcePath}
          </p>
        </Tooltip>
      ) : null}

      {state.phase === 'previewing' && !state.preview ? (
        <p className="text-foreground-secondary flex items-center gap-2 py-2 text-sm">
          <Loader size="inline" shape="circle" />
          {t('itunesImport.readingTheLibrary')}
        </p>
      ) : null}

      {reviewing && state.preview ? (
        <div className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto py-2">
          {state.preview.musicFolderMissing && state.preview.musicFolder ? (
            <Alert tone="warning" className="flex flex-col gap-2 px-3 py-2">
              <p className="text-sm">
                {t('itunesImport.musicFolderMissing', {
                  folder: state.preview.musicFolder,
                })}
              </p>
              <div>
                <Button
                  className="gap-1.5"
                  size="sm"
                  variant="secondary"
                  disabled={working}
                  onClick={() => void state.remapMusicFolder()}
                >
                  <FolderOpenIcon size={14} aria-hidden />
                  {t('itunesImport.chooseWhereMusicIsNow')}
                </Button>
              </div>
            </Alert>
          ) : null}
          <PreviewSummary preview={state.preview} />
          <section
            className="flex flex-col gap-2"
            aria-label={t('itunesImport.folderRemaps')}
          >
            <p className="text-sm font-medium">
              {t('itunesImport.movedYourMusic')}
            </p>
            <p className="text-foreground-secondary text-xs">
              {state.preview.musicFolder
                ? t('library:itunesImportText.replacePathsWithFolder', {
                    folder: state.preview.musicFolder,
                  })
                : t('library:itunesImportText.replacePaths')}
            </p>
            {state.drafts.map((draft, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Input
                    size="sm"
                    label={t('itunesImport.oldFolder')}
                    value={draft.from}
                    onChange={(event) =>
                      state.updateMapping(index, { from: event.target.value })
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Input
                    size="sm"
                    label={t('itunesImport.newFolder')}
                    value={draft.to}
                    onChange={(event) =>
                      state.updateMapping(index, { to: event.target.value })
                    }
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={t(
                    'library:itunesImportDialogBatch30.chooseNewFolderN',
                    {
                      n: index + 1,
                    },
                  )}
                  onClick={() => void state.chooseTarget(index)}
                >
                  <FolderOpenIcon size={14} aria-hidden />
                </Button>
                <Button
                  size="sm"
                  variant="text"
                  aria-label={libraryT()('a11yNamed.removeRemapN', {
                    n: index + 1,
                  })}
                  onClick={() => state.removeMapping(index)}
                >
                  <XIcon size={14} aria-hidden />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                className="gap-1.5"
                size="sm"
                variant="text"
                onClick={state.addMapping}
              >
                <PlusIcon size={14} aria-hidden />
                {t('itunesImport.addFolderRemap')}
              </Button>
              <Button
                className="gap-1.5"
                size="sm"
                variant="secondary"
                disabled={!state.dirty || working}
                onClick={state.refresh}
              >
                {state.phase === 'previewing' ? (
                  <Loader size="inline" shape="circle" />
                ) : null}
                {t('library:itunesImportText.previewAgain')}
              </Button>
            </div>
            {state.dirty ? (
              <Alert tone="warning" className="px-3 py-2 text-xs">
                {t('itunesImport.previewAgainToApplyThe')}
              </Alert>
            ) : null}
          </section>
        </div>
      ) : null}

      {state.phase === 'committing' ? (
        <CommitProgress progress={state.progress} />
      ) : null}

      {state.phase === 'done' && state.result ? (
        <div className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto py-2">
          <ResultSummary result={state.result} preview={state.preview} />
        </div>
      ) : null}

      <Dialog.Actions>
        {state.phase === 'committing' ? null : (
          <Dialog.Close>
            {state.phase === 'done'
              ? t('library:itunesImportDialogStates.done')
              : t('library:itunesImportDialogStates.cancel')}
          </Dialog.Close>
        )}
        {reviewing ? (
          <Button
            variant="text"
            disabled={working}
            onClick={() => void state.pickFile()}
          >
            {text.chooseAnother}
          </Button>
        ) : null}
        {reviewing || state.phase === 'committing' ? (
          <Button
            className="gap-1.5"
            disabled={working || state.dirty || importable === 0}
            onClick={() => void state.commit()}
          >
            {state.phase === 'committing' ? (
              <Loader size="inline" shape="circle" />
            ) : null}
            {t('library:itunesImportDialogBatch30.import')}
          </Button>
        ) : null}
      </Dialog.Actions>
    </Dialog.Root>
  );
}
