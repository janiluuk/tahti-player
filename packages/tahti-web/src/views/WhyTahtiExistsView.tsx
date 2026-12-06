import { CheckIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { ExternalLink } from '@tahti-player/ui';

import { ContentLanguageToggle } from '../components/ContentLanguageToggle';
import { LegalHubLinks } from '../components/LegalHubLinks';
import { PageBackLink } from '../components/PageBackLink';
import { PageFrame, PageHeader } from '../components/PageHeader';
import {
  WHY_SOURCE_URL,
  WHY_TAHTI_EXISTS_COPY,
} from '../content/whyTahtiExists';
import { useContentLocale } from '../lib/contentLocale';

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-primary-strong font-mono text-xs font-semibold tracking-[0.2em] uppercase">
      {children}
    </p>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
      {children}
    </h2>
  );
}

export function WhyTahtiExistsView() {
  const locale = useContentLocale();
  const copy = WHY_TAHTI_EXISTS_COPY[locale];

  return (
    <PageFrame maxWidth="5xl" className="pb-16">
      <PageHeader
        back={<PageBackLink to="/what-is-it" label={copy.backLabel} />}
        title={copy.title}
        subtitle={copy.subtitle}
        meta={<ContentLanguageToggle />}
      />

      <section
        aria-labelledby="why-tahti-exists-title"
        className="border-border bg-background-secondary/30 rounded-2xl border p-6 sm:p-8"
      >
        <Eyebrow>{copy.whyEyebrow}</Eyebrow>
        <h2
          id="why-tahti-exists-title"
          className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {copy.whyTitle}
        </h2>
        <p className="text-foreground-secondary mt-3 max-w-3xl text-sm leading-relaxed sm:text-base">
          {copy.whyLead}
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {copy.whyPoints.map((point) => (
            <article
              key={point.title}
              className="border-border bg-background flex flex-col gap-3 rounded-xl border p-4"
            >
              <h3 className="font-display text-base font-bold tracking-tight">
                {point.title}
              </h3>
              <div className="flex gap-3">
                <XIcon
                  size={16}
                  className="text-foreground-secondary mt-0.5 shrink-0"
                  aria-hidden
                />
                <p className="text-foreground-secondary text-sm leading-relaxed">
                  <span className="text-foreground font-semibold">
                    {copy.whyElsewhereLabel}:{' '}
                  </span>
                  {point.elsewhere}
                </p>
              </div>
              <div className="flex gap-3">
                <CheckIcon
                  size={16}
                  className="text-primary-strong mt-0.5 shrink-0"
                  aria-hidden
                />
                <p className="text-foreground text-sm leading-relaxed">
                  <span className="text-primary-strong font-semibold">
                    {copy.whyTahtiLabel}:{' '}
                  </span>
                  {point.tahti}
                </p>
              </div>
            </article>
          ))}
        </div>
        <p className="text-foreground-secondary mt-5 text-xs">
          {copy.whySourceLabel}:{' '}
          <ExternalLink href={WHY_SOURCE_URL} showIcon>
            {copy.whySourceTitle}
          </ExternalLink>
        </p>
      </section>

      <section className="border-border rounded-2xl border p-6 sm:p-8">
        <Eyebrow>{copy.honestEyebrow}</Eyebrow>
        <SectionTitle>{copy.honestTitle}</SectionTitle>
        <p className="text-foreground-secondary mt-3 max-w-3xl text-sm leading-relaxed sm:text-base">
          {copy.honestLead}
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {copy.honestPoints.map((point) => (
            <article
              key={point.title}
              className="border-border bg-background-secondary/50 flex flex-col gap-2 rounded-xl border p-4"
            >
              <h3 className="font-display text-base font-bold tracking-tight">
                {point.title}
              </h3>
              <p className="text-foreground-secondary text-sm leading-relaxed">
                {point.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <LegalHubLinks />
    </PageFrame>
  );
}
