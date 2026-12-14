import { i18n, type TFunction } from '@tahti-player/i18n';

export function webT(): TFunction<'web'> {
  return i18n.getFixedT(null, 'web');
}

/** `webT()` that also reads `admin:` keys; admin modules only. */
export function adminT(): TFunction<['web', 'admin']> {
  return i18n.getFixedT(null, ['web', 'admin']);
}

/** `webT()` that also reads `studio:` keys; Studio modules only. */
export function studioT(): TFunction<['web', 'studio']> {
  return i18n.getFixedT(null, ['web', 'studio']);
}

/** Listen catalog strings (`listen` namespace). */
export function listenT(): TFunction<'listen'> {
  return i18n.getFixedT(null, 'listen');
}

/** Discover catalog strings (`discover` namespace). */
export function discoverT(): TFunction<'discover'> {
  return i18n.getFixedT(null, 'discover');
}

export function settingsT(): TFunction<['web', 'settings']> {
  return i18n.getFixedT(null, ['web', 'settings']);
}

export function libraryT(): TFunction<['web', 'library']> {
  return i18n.getFixedT(null, ['web', 'library']);
}

export function communityT(): TFunction<['web', 'community']> {
  return i18n.getFixedT(null, ['web', 'community']);
}

export function channelT(): TFunction<['web', 'channel']> {
  return i18n.getFixedT(null, ['web', 'channel']);
}
