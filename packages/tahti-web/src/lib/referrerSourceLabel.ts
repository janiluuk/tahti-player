import { i18n } from '@tahti-player/i18n';

const DIRECT = 'Direct';
const OTHER = 'Other';
const URL_MAX = 48;

export function truncateReferrerLabel(name: string, max = URL_MAX): string {
  if (name.length <= max) {
    return name;
  }
  return `${name.slice(0, Math.max(1, max - 1))}…`;
}

export function isHttpReferrerUrl(name: string): boolean {
  try {
    const url = new URL(name);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function referrerSourceLabel(
  name: string,
  count: number,
  mode: 'host' | 'url',
  locale: string,
): string {
  const listens = i18n.t('studio:referrerSource.listens', {
    count,
    formatted: count.toLocaleString(locale),
  });
  if (name === DIRECT) {
    return `${i18n.t('studio:referrerSource.direct')} · ${listens}`;
  }
  if (name === OTHER) {
    return `${
      mode === 'url'
        ? i18n.t('studio:referrerSource.otherPages')
        : i18n.t('studio:referrerSource.otherSites')
    } · ${listens}`;
  }
  const shown = mode === 'url' ? truncateReferrerLabel(name) : name;
  return `${shown} · ${listens}`;
}

export { DIRECT, OTHER };
