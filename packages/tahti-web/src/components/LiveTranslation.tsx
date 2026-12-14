import { useTranslation, type ParseKeys } from '@tahti-player/i18n';

/** A translated string that follows language changes after it was handed
 * out, for toasts raised before the account's language has loaded. */
export function LiveTranslation({ i18nKey }: { i18nKey: ParseKeys<'web'> }) {
  const { t } = useTranslation('web');
  return <>{t(i18nKey)}</>;
}
