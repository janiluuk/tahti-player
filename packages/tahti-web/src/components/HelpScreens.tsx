import { Link } from '@tanstack/react-router';
import { ArrowUpRightIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { ImageReveal } from '@tahti-player/ui';

import {
  HELP_SCREENS_CAPTURED_AT,
  helpScreenImage,
  helpScreensForSection,
} from '../content/helpScreens';
import { dateLocaleTag } from '../lib/locale';

function splitPath(path: string): { pathname: string; search: string } {
  const [pathname, search = ''] = path.split('?');
  return { pathname: pathname!, search };
}

/** Screenshots of the pages one help section is about, shown inside that
 * section, each linking straight to its page. */
export function HelpSectionScreens({
  slug,
  section,
}: {
  slug: string;
  section: number;
}) {
  const { t } = useTranslation(['web', 'help']);
  const screens = helpScreensForSection(slug, section);
  if (screens.length === 0) {
    return null;
  }
  const captured = new Date(
    `${HELP_SCREENS_CAPTURED_AT}T00:00:00`,
  ).toLocaleDateString(dateLocaleTag(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <ul
      aria-label={t('help:helpView.seeItInTahti')}
      data-testid="help-section-screens"
      className={
        screens.length > 1
          ? 'grid gap-4 sm:grid-cols-2'
          : 'grid max-w-2xl gap-4'
      }
    >
      {screens.map((screen) => {
        const { pathname, search } = splitPath(screen.path);
        return (
          <li key={screen.path}>
            <figure className="flex flex-col gap-1.5">
              <Link
                to={pathname}
                search={Object.fromEntries(new URLSearchParams(search))}
                data-testid="help-screen-link"
                className="group/help-screen border-border bg-background-secondary shadow-shadow block overflow-hidden rounded-md border-(length:--border-width) transition-transform hover:-translate-y-0.5"
              >
                <ImageReveal
                  src={helpScreenImage(slug, screen.index)}
                  alt={t('help:helpView.screenshotOf', { path: screen.path })}
                  loading="lazy"
                  className="aspect-[16/10] w-full"
                  imgClassName="h-full w-full object-cover object-top"
                />
                <span className="border-border flex items-center justify-between gap-2 border-t-(length:--border-width) px-3 py-2 text-sm font-semibold">
                  <span className="font-mono text-xs">{screen.path}</span>
                  <span className="text-primary-strong inline-flex items-center gap-1 text-xs">
                    {t('help:helpView.openPage')}
                    <ArrowUpRightIcon size={14} aria-hidden />
                  </span>
                </span>
              </Link>
              <figcaption className="text-foreground-secondary text-xs">
                {t('help:helpView.screensCaptured', { date: captured })}
              </figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
