import { studioT } from '../../lib/webT';

export function stemStatusLabel(status: string): string {
  const t = studioT();
  switch (status) {
    case 'PENDING':
      return t('studio:statusLabels30i.stem.PENDING');
    case 'PROCESSING':
      return t('studio:statusLabels30i.stem.PROCESSING');
    case 'READY':
      return t('studio:statusLabels30i.stem.READY');
    case 'ERROR':
      return t('studio:statusLabels30i.stem.ERROR');
    default:
      return status;
  }
}

export function episodeStatusLabel(status: string): string {
  const t = studioT();
  switch (status) {
    case 'DRAFT':
      return t('studio:statusLabels30i.episode.DRAFT');
    case 'PENDING_APPROVAL':
      return t('studio:statusLabels30i.episode.PENDING_APPROVAL');
    case 'APPROVED':
      return t('studio:statusLabels30i.episode.APPROVED');
    case 'SCHEDULED':
      return t('studio:statusLabels30i.episode.SCHEDULED');
    case 'LIVE':
      return t('studio:statusLabels30i.episode.LIVE');
    default:
      return status;
  }
}
