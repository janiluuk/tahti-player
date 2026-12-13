import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import type {
  NativeLibraryImportProgress,
  NativeLibraryImportResult,
  TahtiNativeLibrary,
} from '../../lib/nativeLibrary';
import { libraryT } from '../../lib/webT';
import { describeImportFailures } from './importFailures';

// The panel remounts on every visit to the library; offer an interrupted
// import from an earlier session once per app run, not on each visit.
let pendingImportOffered = false;

export function resetPendingImportOfferForTests() {
  pendingImportOffered = false;
}

/**
 * Importing files and folders (picker, drag-and-drop, retry of failures) with
 * live progress and cancellation. `refresh` reloads the library afterwards.
 */
export function useNativeImport(
  library: TahtiNativeLibrary | null,
  setLoading: (loading: boolean) => void,
  refresh: () => Promise<void>,
) {
  const [progress, setProgress] = useState<NativeLibraryImportProgress | null>(
    null,
  );
  const lastFailedPathsRef = useRef<string[]>([]);
  // Callers pass a fresh `refresh` every render; going through a ref keeps
  // `runImport` (and the drop subscription and the toast's Retry button)
  // stable instead of resubscribing on every search keystroke.
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!library) {
      return;
    }
    return library.onImportProgress((next) => {
      setProgress(next.currentPath === null ? null : next);
    });
  }, [library]);

  const runImportRef = useRef<
    (
      action: (lib: TahtiNativeLibrary) => Promise<NativeLibraryImportResult>,
    ) => Promise<void>
  >(() => Promise.resolve());

  const reportImportResult = (result: NativeLibraryImportResult) => {
    const t = libraryT();
    lastFailedPathsRef.current = result.errors.map((failure) => failure.path);
    if (result.imported > 0) {
      toast.success(
        t('library:nativeImportLeftovers.imported', { count: result.imported }),
      );
    }
    if (result.errors.length) {
      toast.error(
        t('library:nativeImportLeftovers.filesFailed', {
          count: result.errors.length,
        }),
        {
          description: describeImportFailures(result.errors),
          action: {
            label: t('library:nativeImportLeftovers.retry'),
            onClick: () => void retry(),
          },
        },
      );
    }
    if (result.cancelled) {
      toast.info(
        t('library:nativeImportLeftovers.importCancelled'),
        library?.resumeImport
          ? {
              description: t('library:nativeImportLeftovers.filesKept'),
              action: {
                label: t('library:nativeImportLeftovers.resume'),
                onClick: () => void resume(),
              },
            }
          : undefined,
      );
    }
    if (
      !result.imported &&
      !result.errors.length &&
      !result.cancelled &&
      result.skipped
    ) {
      toast.info(
        t('library:nativeImportLeftovers.unsupported', {
          count: result.skipped,
        }),
      );
    }
  };

  const runImport = useCallback(
    async (
      action: (lib: TahtiNativeLibrary) => Promise<NativeLibraryImportResult>,
    ) => {
      if (!library) {
        return;
      }
      setLoading(true);
      setProgress(null);
      try {
        reportImportResult(await action(library));
        await refreshRef.current();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : libraryT()('library:nativeImportLeftovers.importFailed'),
        );
      } finally {
        setLoading(false);
        setProgress(null);
      }
    },
    [library, setLoading],
  );
  runImportRef.current = runImport;

  const resume = useCallback(
    () =>
      runImportRef.current((lib) =>
        lib.resumeImport
          ? lib.resumeImport()
          : Promise.resolve({
              imported: 0,
              skipped: 0,
              errors: [],
              cancelled: false,
            }),
      ),
    [],
  );

  useEffect(() => {
    if (
      !library?.pendingImport ||
      !library.resumeImport ||
      pendingImportOffered
    ) {
      return;
    }
    let active = true;
    library
      .pendingImport()
      .then((pending) => {
        if (!active || !pending || pendingImportOffered) {
          return;
        }
        pendingImportOffered = true;
        const t = libraryT();
        toast.info(
          t('library:nativeImportLeftovers.interrupted', {
            count: pending.files,
          }),
          {
            duration: Infinity,
            action: {
              label: t('library:nativeImportLeftovers.resume'),
              onClick: () => void resume(),
            },
            cancel: {
              label: t('library:nativeImportLeftovers.discard'),
              onClick: () => void library.discardPendingImport?.(),
            },
          },
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [library, resume]);

  const retry = () => {
    const paths = lastFailedPathsRef.current;
    return paths.length
      ? runImportRef.current((lib) => lib.importPaths(paths))
      : Promise.resolve();
  };

  useEffect(() => {
    if (!library) {
      return;
    }
    return library.onFilesDropped((paths) => {
      void runImport((lib) => lib.importPaths(paths));
    });
  }, [library, runImport]);

  return {
    progress,
    clearProgress: () => setProgress(null),
    importFiles: () => runImport((lib) => lib.import()),
    importFolder: () => runImport((lib) => lib.importFolder()),
    cancel: () => {
      void library?.cancelImport();
    },
  };
}
