import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  InlineError,
  InlineLoader,
  Input,
  Loader,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import { formatNumber } from '../../lib/locale';
import type { NativeProviderImport } from '../../lib/nativeLibrary';
import { formatBytes } from '../../lib/storageFormat';
import type { SetImportSource } from './setImportSources';
import {
  useProviderSetImport,
  type SetImportRow,
  type SetImportSpace,
} from './useProviderSetImport';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** Which provider the set comes from, e.g. `hearthisSetSource`. */
  source: SetImportSource;
  providerImport: NativeProviderImport;
  /** Called after tracks were added, so the library list refreshes. */
  onImported: () => void;
};

const formatCount = (count: number) => formatNumber(count);

function formatDuration(totalSec: number): string {
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.round((totalSec % 3600) / 60);
  return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
}

function rowStatus(
  row: SetImportRow,
  t: TFunction<['web', 'library']>,
): string {
  switch (row.state) {
    case 'ready':
      return '';
    case 'unavailable':
      return t('library:providerSetImportDialogBatch30.notOfferedForDownload');
    case 'waiting':
      return t('library:providerSetImportDialogBatch30.waiting');
    case 'downloading':
      return row.percent === null
        ? t('library:providerSetImportDialogBatch30.downloading')
        : t('library:providerSetImportDialogBatch30.downloadingPercent', {
            percent: row.percent,
          });
    case 'imported':
      return t('library:providerSetImportDialogBatch30.imported');
    case 'skipped':
      return t('library:providerSetImportDialogBatch30.alreadyInLibrary');
    case 'failed':
      return row.error
        ? t('library:providerSetImportDialogBatch30.failedError', {
            error: row.error,
          })
        : t('library:providerSetImport.failed');
    case 'cancelled':
      return t('library:providerSetImportDialogBatch30.cancelled');
  }
}

function spaceSummary(
  space: SetImportSpace & { status: 'ready' },
  t: TFunction<['web', 'library']>,
): string {
  const { neededBytes, sized, unknownSize, freeBytes } = space.value;
  if (sized + unknownSize === 0) {
    return t('library:providerSetImportDialogBatch30.everyTrackInLibrary');
  }
  const needed =
    sized === 0
      ? t('library:providerSetImportDialogBatch30.fileSizesNotListed')
      : t('library:providerSetImportDialogBatch30.aboutNeeded', {
          size: formatBytes(neededBytes),
        }) +
        (unknownSize
          ? t('library:providerSetImportDialogBatch30.unknownSizeSuffix', {
              count: unknownSize,
              n: formatCount(unknownSize),
            })
          : '');
  const free =
    freeBytes === null
      ? t('library:providerSetImportDialogBatch30.freeSpaceUnknown')
      : t('library:providerSetImportDialogBatch30.freeOnDisk', {
          size: formatBytes(freeBytes),
        });
  return t('library:providerSetImportDialogBatch30.neededAndFree', {
    needed,
    free,
  });
}

function SpaceLine({
  space,
  onRecheck,
}: {
  space: SetImportSpace;
  onRecheck: () => void;
}) {
  const { t } = useTranslation(['web', 'library']);
  if (space.status === 'idle') {
    return null;
  }
  if (space.status === 'checking') {
    return (
      <p className="text-foreground-secondary flex items-center gap-2 text-xs">
        <Loader size="xs" shape="circle" />
        {t('library:providerSetImport.checkingFileSizes')}
      </p>
    );
  }
  if (space.status === 'failed') {
    return (
      <p className="text-foreground-secondary text-xs">
        {t('library:providerSetImportDialogBatch30.couldNotCheckSizes', {
          error: space.error,
        })}
      </p>
    );
  }
  const { verdict, neededBytes, freeBytes } = space.value;
  return (
    <div className="flex flex-col gap-1 text-xs">
      <p className="text-foreground-secondary">{spaceSummary(space, t)}</p>
      {verdict === 'tight' ? (
        <Alert tone="warning" className="px-3 py-2 text-xs">
          {t('library:providerSetImport.theSetFitsButLeaves')}
        </Alert>
      ) : null}
      {verdict === 'notEnough' ? (
        <Alert tone="error" className="px-3 py-2 text-xs">
          <span className="flex items-center justify-between gap-2">
            <span>
              {t('library:providerSetImportDialogBatch30.notEnoughSpace', {
                size: formatBytes(neededBytes - (freeBytes ?? 0)),
              })}
            </span>
            <Button variant="text" size="xs" onClick={onRecheck}>
              {t('library:providerSetImport.checkAgain')}
            </Button>
          </span>
        </Alert>
      ) : null}
    </div>
  );
}

function TrackRows({ rows }: { rows: SetImportRow[] }) {
  const { t } = useTranslation(['web', 'library']);
  return (
    <ol
      className="border-border flex max-h-[40vh] flex-col overflow-y-auto rounded-md border text-sm"
      aria-label={t('library:providerSetImport.tracksInTheSet')}
    >
      {rows.map((row, index) => (
        <li
          key={row.track.id}
          className="border-border flex items-center gap-3 border-b px-3 py-2 last:border-b-0"
          data-state={row.state}
        >
          <span className="text-foreground-secondary w-6 shrink-0 text-right text-xs tabular-nums">
            {index + 1}
          </span>
          <Tooltip
            content={row.track.title}
            side="top"
            wrapperClassName="min-w-0 flex-1"
          >
            <span
              className={`min-w-0 flex-1 truncate ${row.state === 'unavailable' ? 'text-foreground-secondary' : ''}`}
            >
              {row.track.title}
            </span>
          </Tooltip>
          {row.state === 'failed' ? (
            <Badge variant="pill" color="red">
              {t('library:providerSetImport.failed')}
            </Badge>
          ) : null}
          <span
            className={`shrink-0 text-xs ${row.state === 'failed' ? 'text-accent-red-strong max-w-[45%] truncate' : 'text-foreground-secondary'}`}
            title={row.error ?? undefined}
          >
            {row.state === 'failed' ? row.error : rowStatus(row, t)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Downloads a provider set (hearthis.at, SoundCloud) into the desktop
 * library. Only tracks the uploader offers for download are fetched; streams
 * are never saved. Each finished file becomes a normal library track, and the
 * set can land in a playlist in its original order.
 */
export function ProviderSetImportDialog({
  isOpen,
  onClose,
  source,
  providerImport,
  onImported,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const state = useProviderSetImport({
    isOpen,
    source,
    providerImport,
    onImported,
  });
  const running = state.phase === 'running';
  const notEnoughSpace =
    state.space.status === 'ready' && state.space.value.verdict === 'notEnough';
  const unavailable = state.rows.length - state.downloadable;
  const totalSec = state.rows
    .filter((row) => row.track.download)
    .reduce((sum, row) => sum + row.track.durationSec, 0);

  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={() => (running ? undefined : onClose())}
      className="max-w-xl"
    >
      <Dialog.Title>
        {t('library:providerSetImportDialogBatch30.title', {
          provider: source.label,
        })}
      </Dialog.Title>
      <Dialog.Description>
        {t('library:providerSetImport.downloadsTheTracksTheUploader')}
      </Dialog.Description>

      {state.error ? <InlineError>{state.error}</InlineError> : null}

      {state.phase === 'pick' ? (
        <div className="flex flex-col gap-3 py-2">
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              state.loadLink();
            }}
          >
            <div className="min-w-0 flex-1">
              <Input
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('library:providerSetImport.setLink')}
                placeholder={source.linkPlaceholder}
                value={state.link}
                onChange={(event) => state.setLink(event.target.value)}
              />
            </div>
            <Button type="submit" disabled={!state.link.trim()}>
              {t('library:providerSetImport.loadSet')}
            </Button>
          </form>
          {state.yourSets.length > 0 ? (
            <div className="flex flex-col gap-1">
              <p className="text-foreground-secondary text-xs font-medium">
                {t('library:providerSetImport.yourSets')}
              </p>
              {state.yourSets.map((set) => (
                <Button
                  key={set.id}
                  variant="text"
                  size="flexible"
                  className="justify-between px-2 py-1.5 text-left"
                  onClick={() => state.loadSet(set)}
                >
                  <span className="truncate">{set.title}</span>
                  <span className="text-foreground-secondary shrink-0 text-xs">
                    {t('library:providerSetImportDialogBatch30.trackCount', {
                      count: set.trackCount,
                      n: formatCount(set.trackCount),
                    })}
                  </span>
                </Button>
              ))}
            </div>
          ) : null}
          {state.yourSetsError ? (
            <p className="text-foreground-secondary text-xs">
              {t('library:providerSetImportDialogBatch30.couldNotListSets', {
                provider: source.label,
                error: state.yourSetsError,
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      {state.phase === 'loading' ? (
        <InlineLoader
          label={t('library:providerSetImport.loadingTheSet')}
          className="py-2"
        />
      ) : null}

      {state.phase === 'review' ||
      state.phase === 'running' ||
      state.phase === 'done' ? (
        <div className="flex flex-col gap-3 py-2">
          {state.phase === 'review' ? (
            <>
              <Input
                label={t('library:providerSetImport.playlistAndFolderName')}
                value={state.title}
                onChange={(event) => state.setTitle(event.target.value)}
              />
              <p className="text-foreground-secondary text-xs break-all">
                {t('library:providerSetImportDialogBatch30.savesTo', {
                  destination: state.destination || '…',
                })}
              </p>
              <SpaceLine space={state.space} onRecheck={state.recheckSpace} />
            </>
          ) : null}
          <p role="status" className="text-sm">
            {state.phase === 'done' && state.result
              ? [
                  t('library:providerSetImportDialogBatch30.tracksImported', {
                    count: state.result.imported,
                    n: formatCount(state.result.imported),
                  }),
                  state.result.skipped
                    ? t(
                        'library:providerSetImportDialogBatch30.skippedInLibrary',
                        {
                          n: state.result.skipped,
                        },
                      )
                    : '',
                  state.result.failures.length
                    ? t('library:providerSetImportDialogBatch30.failedCount', {
                        n: state.result.failures.length,
                      })
                    : '',
                  state.result.cancelled
                    ? t('library:providerSetImportDialogBatch30.stoppedEarly')
                    : '',
                ]
                  .filter(Boolean)
                  .join(', ') + '.'
              : t('library:providerSetImportDialogBatch30.canBeDownloaded', {
                  count: state.rows.length,
                  downloadable: state.downloadable,
                  n: formatCount(state.rows.length),
                  duration: formatDuration(totalSec),
                }) +
                (unavailable
                  ? t(
                      'library:providerSetImportDialogBatch30.notOfferedSuffix',
                      {
                        count: unavailable,
                      },
                    )
                  : '')}
          </p>
          <TrackRows rows={state.rows} />
          {state.phase === 'review' ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <span aria-hidden>
                {t('library:providerSetImport.addTheSetToA')}
              </span>
              <Toggle
                label={t('library:providerSetImport.addTheSetToA')}
                checked={state.makePlaylist}
                onChange={state.setMakePlaylist}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <Dialog.Actions>
        {state.phase === 'running' ? (
          <Button variant="text" intent="danger" onClick={state.cancel}>
            {t('library:providerSetImport.cancelDownload')}
          </Button>
        ) : (
          <Dialog.Close>
            {state.phase === 'done'
              ? t('library:providerSetImportDialogStates.done')
              : t('library:providerSetImportDialogStates.cancel')}
          </Dialog.Close>
        )}
        {state.phase === 'review' ? (
          <>
            <Button variant="text" onClick={state.back}>
              {t('library:providerSetImport.back')}
            </Button>
            <Button
              disabled={
                state.downloadable === 0 || !state.destination || notEnoughSpace
              }
              onClick={state.start}
            >
              {t('library:providerSetImportDialogBatch30.downloadTracks', {
                count: state.downloadable,
                n: formatCount(state.downloadable),
              })}
            </Button>
          </>
        ) : null}
        {state.phase === 'running' ? (
          <Button className="gap-1.5" disabled>
            <Loader size="inline" shape="circle" />
            {t('library:providerSetImport.downloading')}
          </Button>
        ) : null}
        {state.phase === 'done' && state.failedCount > 0 ? (
          <Button variant="secondary" onClick={state.retryFailed}>
            {t('library:providerSetImportDialogBatch30.retryTracks', {
              count: state.failedCount,
              n: formatCount(state.failedCount),
            })}
          </Button>
        ) : null}
      </Dialog.Actions>
    </Dialog.Root>
  );
}
