import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ViewShell } from '@tahti-player/ui';

import { LegalHubLinks } from './LegalHubLinks';
import { PageBackLink } from './PageBackLink';

export function LegalDocSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function LegalDocShell({
  title,
  meta,
  children,
}: {
  title: string;
  meta: string;
  children: ReactNode;
}) {
  const { t } = useTranslation('web');
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageBackLink to="/help" label={t('legalDocShellText.helpCenter')} />
      <ViewShell title={title} subtitle={meta} classes={{ root: 'px-0 pt-0' }}>
        <div className="flex flex-col gap-6">
          {children}
          <LegalHubLinks />
        </div>
      </ViewShell>
    </div>
  );
}
