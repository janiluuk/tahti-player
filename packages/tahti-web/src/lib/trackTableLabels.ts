import { i18n } from '@tahti-player/i18n';
import type { TrackTableLabels } from '@tahti-player/ui';

export const trackTableLabels: TrackTableLabels = {
  headers: {
    get artist() {
      return i18n.t('web:trackTableHeaders.artist');
    },
    get title() {
      return i18n.t('web:trackTableHeaders.title');
    },
    get album() {
      return i18n.t('web:trackTableHeaders.source');
    },
    get duration() {
      return i18n.t('web:trackTableHeaders.duration');
    },
    get releaseDate() {
      return i18n.t('web:trackTableHeaders.released');
    },
  },
  get favorite() {
    return i18n.t('web:actions.like');
  },
  get unfavorite() {
    return i18n.t('web:actions.unlike');
  },
  get play() {
    return i18n.t('web:actions.play');
  },
  get pause() {
    return i18n.t('web:actions.pause');
  },
  get playAll() {
    return i18n.t('web:actions.playAll');
  },
  get addAllToQueue() {
    return i18n.t('web:actions.addAllToQueue');
  },
  get addToQueue() {
    return i18n.t('web:actions.addToQueue');
  },
  get inQueue() {
    return i18n.t('web:actions.inQueue');
  },
  get trackOptions() {
    return i18n.t('web:trackTableHeaders.trackOptions');
  },
  get remove() {
    return i18n.t('web:trackTableHeaders.removeFromList');
  },
  get filterPlaceholder() {
    return i18n.t('web:library.filterTracks');
  },
};
