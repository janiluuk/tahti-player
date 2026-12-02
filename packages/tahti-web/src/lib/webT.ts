import { i18n, type TFunction } from '@tahti-player/i18n';

export function webT(): TFunction<'web'> {
  return i18n.getFixedT(null, 'web');
}

/** `webT()` that also reads `admin:` keys; admin modules only. */
export function adminT(): TFunction<['web', 'admin']> {
  return i18n.getFixedT(null, ['web', 'admin']);
}
