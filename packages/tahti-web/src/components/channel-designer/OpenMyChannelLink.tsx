import { Link } from '@tanstack/react-router';

import { useTranslation } from '@tahti-player/i18n';

import { useSettingsModalStore } from '../../stores/settingsModalStore';

const linkClass =
  "text-primary-strong relative inline-flex min-h-6 items-center text-sm font-semibold underline-offset-2 hover:underline pointer-coarse:before:absolute pointer-coarse:before:-inset-x-1 pointer-coarse:before:-inset-y-2.5 pointer-coarse:before:content-['']";

export function OpenMyChannelLink({
  channelSlug,
  username,
}: {
  channelSlug?: string;
  username: string;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const close = () => useSettingsModalStore.getState().close();
  const label = t('channel:channelDesignerText.openMyChannel');
  return channelSlug ? (
    <Link
      to="/channel/$slug"
      params={{ slug: channelSlug }}
      onClick={close}
      className={linkClass}
    >
      {label}
    </Link>
  ) : (
    <Link
      to="/u/$username"
      params={{ username }}
      onClick={close}
      className={linkClass}
    >
      {label}
    </Link>
  );
}
