import { ActivityIcon, PauseIcon, PlayIcon, XIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Loader } from '@tahti-player/ui';

import { formatNumber } from '../lib/locale';
import type {
  NativeAnalysisProgress,
  NativeAnalysisResult,
  NativeAnalysisSummary,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { libraryT } from '../lib/webT';

/** Toast text for a finished (or cancelled) analysis run. */
export function analysisResultMessage(result: NativeAnalysisResult): string {
  const parts = [
    libraryT()('library:analysisResult30j.analyzed', {
      count: result.analyzed,
    }),
  ];
  if (result.reused > 0) {
    parts.push(
      libraryT()('library:analysisResult30j.reused', { count: result.reused }),
    );
  }
  if (result.failed > 0) {
    parts.push(
      libraryT()('library:analysisResult30j.failed', { count: result.failed }),
    );
  }
  return parts.join(', ');
}

/**
 * Runs analysis on `ids` (the whole library when empty) and reports through
 * toasts. Shared by the library-wide control and the selection toolbar.
 */
export async function runAnalysis(
  library: TahtiNativeLibrary,
  ids: string[],
  force = false,
): Promise<NativeAnalysisResult | null> {
  try {
    const result = await library.analysis.analyze(ids, force);
    if (result.cancelled) {
      toast.message(i18n.t('web:batch56.analysisStopped'), {
        description: i18n.t('web:batch56.analysisRunAgain', {
          result: analysisResultMessage(result),
        }),
      });
    } else {
      toast.success(i18n.t('web:toasts.analysisFinished'), {
        description: analysisResultMessage(result),
      });
    }
    return result;
  } catch (failure) {
    toast.error(
      failure instanceof Error
        ? failure.message
        : libraryT()('library:localLibraryAnalysisLeftovers.couldNotAnalyze'),
    );
    return null;
  }
}

type Props = {
  library: TahtiNativeLibrary;
  onChanged: () => void;
};

/**
 * Library-wide analysis: how much is analyzed, plus start / pause / stop for
 * the background job. One track is decoded at a time, so playback is not
 * starved; results are saved per track, so stopping loses nothing.
 */
export function LocalLibraryAnalysis({ library, onChanged }: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [summary, setSummary] = useState<NativeAnalysisSummary | null>(null);
  const [progress, setProgress] = useState<NativeAnalysisProgress | null>(null);
  const [starting, setStarting] = useState(false);
  const [paused, setPaused] = useState(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const next = await library.analysis.summary();
      if (alive.current) {
        setSummary(next);
        setPaused(next.paused);
      }
    } catch {
      // The summary is informational; the controls still work without it.
    }
  }, [library]);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const stop = library.analysis.onProgress((next) => {
      if (alive.current) {
        setProgress(next);
      }
    });
    return () => {
      alive.current = false;
      stop();
    };
  }, [library, refresh]);

  const running = starting || summary?.running === true;

  const start = async (force: boolean) => {
    setStarting(true);
    setProgress(null);
    try {
      await runAnalysis(library, [], force);
    } finally {
      if (alive.current) {
        setStarting(false);
        setPaused(false);
        setProgress(null);
      }
      onChanged();
      void refresh();
    }
  };

  const togglePause = async () => {
    const next = !paused;
    setPaused(next);
    try {
      await library.analysis.pause(next);
    } catch (failure) {
      setPaused(!next);
      toast.error(
        failure instanceof Error
          ? failure.message
          : t('library:localLibraryAnalysisLeftovers.couldNotPause'),
      );
    }
  };

  const remaining = summary ? summary.total - summary.analyzed : 0;
  return (
    <div
      className="border-border flex flex-wrap items-center gap-1 rounded-md border p-2"
      data-testid="library-analysis"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold">
          {t('library:localLibraryAnalysis.audioAnalysis')}
        </p>
        <p className="text-foreground-secondary truncate text-xs" role="status">
          {running && progress
            ? `${t(paused ? 'library:localLibraryAnalysisStates.pausedProgress' : 'library:localLibraryAnalysisStates.analyzingProgress', { done: Math.min(progress.done + 1, progress.total), total: progress.total })}${progress.currentTitle ? ` - ${progress.currentTitle}` : ''}`
            : summary
              ? t('library:localLibraryAnalysisStates.analyzedSummary', {
                  done: formatNumber(summary.analyzed),
                  total: formatNumber(summary.total),
                })
              : t('library:localLibraryAnalysisStates.idleSummary')}
        </p>
      </div>
      {running ? (
        <>
          <Button
            className="gap-1.5"
            size="sm"
            variant="text"
            onClick={() => void togglePause()}
          >
            {paused ? (
              <PlayIcon size={14} aria-hidden />
            ) : (
              <PauseIcon size={14} aria-hidden />
            )}
            {paused
              ? t('library:localLibraryAnalysisStates.resume')
              : t('library:localLibraryAnalysisStates.pause')}
          </Button>
          <Button
            className="gap-1.5"
            size="sm"
            variant="text"
            onClick={() => void library.analysis.cancel()}
          >
            <XIcon size={14} aria-hidden />
            {t('library:localLibraryAnalysis.stop')}
          </Button>
        </>
      ) : (
        <Button
          className="gap-1.5"
          size="sm"
          variant="text"
          disabled={summary !== null && remaining === 0}
          onClick={() => void start(false)}
        >
          <ActivityIcon size={14} aria-hidden />
          {summary && summary.analyzed > 0 && remaining > 0
            ? t('library:localLibraryAnalysisStates.analyzeRemaining', {
                remaining: formatNumber(remaining),
              })
            : t('library:localLibraryAnalysisStates.analyzeLibrary')}
        </Button>
      )}
      {starting && !progress ? (
        <Loader
          size="inline"
          shape="circle"
          label={t('library:localLibraryAnalysis.starting')}
        />
      ) : null}
    </div>
  );
}
