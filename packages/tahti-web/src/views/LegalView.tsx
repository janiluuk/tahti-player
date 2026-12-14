import { useTranslation } from '@tahti-player/i18n';
import { ExternalLink } from '@tahti-player/ui';

import { LegalHubLinks } from '../components/LegalHubLinks';
import { PageBackLink } from '../components/PageBackLink';
import { PageHeader } from '../components/PageHeader';
import { PageEmpty } from '../components/PageStates';
import { getLegalPage } from '../content/legal';
import { useContentLocale } from '../lib/contentLocale';

const PRODUCTION = 'https://tahti.live';

export function LegalView({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'help']);
  const locale = useContentLocale();
  const page = getLegalPage(slug, locale);
  if (!page) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <PageEmpty title={t('empties.pageNotFound')} headingLevel={1} />
      </div>
    );
  }

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        back={
          <PageBackLink
            to="/what-is-it"
            label={t('help:legalViewText.whatIsTahti')}
          />
        }
        title={page.title}
        subtitle={page.description}
        meta={
          <ExternalLink
            href={`${PRODUCTION}${page.productionPath}`}
            className="no-underline underline-offset-2 hover:underline"
          >
            {t('jsxText30j.fullPageOn', { path: page.productionPath })}
          </ExternalLink>
        }
      />
      {page.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="font-display text-xl font-bold tracking-tight">
            {section.heading}
          </h2>
          {section.paragraphs.map((p) => (
            <p
              key={p.slice(0, 48)}
              className="text-foreground-secondary text-sm leading-relaxed"
            >
              {p}
            </p>
          ))}
        </section>
      ))}
      <LegalHubLinks />
    </article>
  );
}
