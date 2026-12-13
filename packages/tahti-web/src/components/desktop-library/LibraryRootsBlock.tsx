import {
  FolderPlusIcon,
  Link2Icon,
  RefreshCwIcon,
  TrashIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Loader, Toggle, Tooltip } from '@tahti-player/ui';

import type { NativeLibraryRoot } from '../../lib/nativeLibrary';
import { basename } from './pathLabels';

type Props = {
  roots: NativeLibraryRoot[];
  /** Whether the desktop runtime can pause folder watching at all. */
  canToggleWatching: boolean;
  watching: boolean;
  /** `'add'`, `'rescan'` or a root id while that action runs. */
  rootBusy: string | null;
  loading: boolean;
  onAdd: () => void;
  onRescan: () => void;
  onRelink: (root: NativeLibraryRoot) => void;
  onStopWatching: (root: NativeLibraryRoot) => void;
  onChangeWatching: (enabled: boolean) => void;
};

/** The "Watched folders" block: add, rescan, relink and stop watching. */
export function LibraryRootsBlock({
  roots,
  canToggleWatching,
  watching,
  rootBusy,
  loading,
  onAdd,
  onRescan,
  onRelink,
  onStopWatching,
  onChangeWatching,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  return (
    <div
      className="border-border flex flex-col gap-1.5 rounded-md border p-2"
      data-testid="library-roots"
    >
      <div className="flex items-center gap-1">
        <p className="flex-1 text-xs font-semibold">
          {t('library:libraryRoots.watchedFolders')}
        </p>
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          onClick={() => onAdd()}
          disabled={loading || rootBusy !== null}
        >
          {rootBusy === 'add' ? (
            <Loader size="inline" shape="circle" />
          ) : (
            <FolderPlusIcon size={14} aria-hidden />
          )}
          {t('library:libraryRootsBlockText.addFolder')}
        </Button>
        {roots.length > 0 && canToggleWatching ? (
          <Toggle
            label={t('library:libraryRoots.watchFoldersForChanges')}
            checked={watching}
            onChange={(enabled) => onChangeWatching(enabled)}
          />
        ) : null}
        {roots.length > 0 ? (
          <Button
            className="gap-1.5"
            size="sm"
            variant="text"
            onClick={() => onRescan()}
            disabled={loading || rootBusy !== null}
          >
            {rootBusy === 'rescan' ? (
              <Loader size="inline" shape="circle" />
            ) : (
              <RefreshCwIcon size={14} aria-hidden />
            )}
            {t('library:libraryRootsBlockBatch34.rescan')}
          </Button>
        ) : null}
      </div>
      {roots.length === 0 ? (
        <p className="text-foreground-secondary text-xs">
          {t('library:libraryRoots.addAFolderToKeep')}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {roots.map((root) => (
            <li key={root.id} className="flex items-center gap-2">
              <Tooltip
                content={root.path}
                side="top"
                wrapperClassName="min-w-0 flex-1"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">
                    {basename(root.path)}
                  </p>
                  <p
                    className={
                      root.available
                        ? 'text-foreground-secondary truncate text-[10px]'
                        : 'text-accent-red-strong truncate text-[10px]'
                    }
                  >
                    {root.available
                      ? `${t('library:libraryRootsBlockBatch34.trackCount', {
                          count: root.trackCount,
                        })}${
                          root.missingCount
                            ? t(
                                'library:libraryRootsBlockBatch34.missingCount',
                                {
                                  n: root.missingCount,
                                },
                              )
                            : ''
                        }`
                      : t('library:libraryRootsBlockBatch34.folderNotFound')}
                  </p>
                </div>
              </Tooltip>
              <Tooltip
                content={t('library:libraryRoots.relinkToAnotherFolder')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="text"
                  aria-label={t('library:libraryRootsBlockBatch34.relinkName', {
                    name: basename(root.path),
                  })}
                  onClick={() => onRelink(root)}
                  disabled={loading || rootBusy !== null}
                >
                  {rootBusy === root.id ? (
                    <Loader size="inline" shape="circle" />
                  ) : (
                    <Link2Icon size={14} aria-hidden />
                  )}
                </Button>
              </Tooltip>
              <Tooltip
                content={t('library:libraryRoots.stopWatching')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="text"
                  intent="danger"
                  aria-label={t('templateText.stopWatching', {
                    name: basename(root.path),
                  })}
                  onClick={() => onStopWatching(root)}
                  disabled={rootBusy !== null}
                >
                  <TrashIcon size={14} aria-hidden />
                </Button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
