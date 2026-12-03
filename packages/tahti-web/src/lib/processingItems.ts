import { i18n } from '@tahti-player/i18n';

import type { ProcessingJob } from '../stores/processingJobsStore';

export type ArchiveProcessingSource = {
  id: string;
  title: string;
  status: string;
};

/** Merge local upload jobs with archive PENDING/PROCESSING rows (TopNav + Status Bar). */
export function mergeProcessingItems(
  localJobs: ProcessingJob[],
  archiveItems: ArchiveProcessingSource[],
): ProcessingJob[] {
  const fromArchive = archiveItems
    .filter((item) => item.status === 'PENDING' || item.status === 'PROCESSING')
    .map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status as 'PENDING' | 'PROCESSING',
    }));
  return [...localJobs, ...fromArchive].filter(
    (job, index, jobs) =>
      jobs.findIndex((candidate) => candidate.id === job.id) === index,
  );
}

/** Status Bar fills the bottom slot only when the compact player would not. */
/**
 * The status bar (tracks, notifications, storage, encoding) belongs to the
 * desktop app only; the web app never shows it (user decision 2026-09-28,
 * docs/DECISIONS.md).
 */
export function shouldShowConnectedStatusBar(opts: {
  desktopApp: boolean;
  signedIn: boolean;
  playerBarVisible: boolean;
  hasPlayable: boolean;
  fullScreenPlayerOpen: boolean;
}): boolean {
  if (!opts.desktopApp || !opts.signedIn || opts.fullScreenPlayerOpen) {
    return false;
  }
  const compactPlayerShowing = opts.playerBarVisible && opts.hasPlayable;
  return !compactPlayerShowing;
}

export function encodingStatusLabel(jobs: ProcessingJob[]): string | null {
  if (jobs.length === 0) {
    return null;
  }
  if (jobs.length === 1) {
    return i18n.t('web:processingItems.encodingOne', { title: jobs[0]!.title });
  }
  return i18n.t('web:processingItems.encodingMany', { count: jobs.length });
}
