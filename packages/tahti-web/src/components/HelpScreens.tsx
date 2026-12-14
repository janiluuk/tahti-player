import { Link } from '@tanstack/react-router';
import { ArrowUpRightIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { ImageReveal } from '@tahti-player/ui';

import {
  HELP_SCREENS,
  HELP_SCREENS_CAPTURED_AT,
  helpScreenImage,
} from '../content/helpScreens';
import { dateLocaleTag } from '../lib/locale';

function splitPath(path: string): { pathname: string; search: string } {
  const [pathname, search = ''] = path.split('?');
  return { pathname: pathname!, search };
}

/** The pages a help article is about: a recent screenshot of each, linking
 * straight to the page. */
export function HelpScreens({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'help']);
  const screens = HELP_SCREENS[slug];
  if (!screens || screens.length === 0) {
    return null;
  }
  const captured = new Date(`${HELP_SCREENS_CAPTURED_AT}T00:00:00`);
  return (
    <section
      aria-labelledby="help-screens-title"
      data-testid="help-screens"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="help-screens-title"
          className="font-display text-lg font-bold tracking-tight"
        >
          {t('help:helpView.seeItInTahti')}
        </h2>
        <p className="text-foreground-secondary text-xs">
          {t('help:helpView.screensCaptured', {
            date: captured.toLocaleDateString(dateLocaleTag(), {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }),
          })}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {screens.map((screen, index) => {
          const { pathname, search } = splitPath(screen.path);
          return (
            <li key={screen.path}>
              <Link
                to={pathname}
                search={Object.fromEntries(new URLSearchParams(search))}
                data-testid="help-screen-link"
                className="group/help-screen border-border bg-background-secondary shadow-shadow block overflow-hidden rounded-md border-(length:--border-width) transition-transform hover:-translate-y-0.5"
              >
                <ImageReveal
                  src={helpScreenImage(slug, index)}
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
            </li>
          );
        })}
      </ul>
    </section>
  );
}
