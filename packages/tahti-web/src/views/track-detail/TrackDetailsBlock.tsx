import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, LinkifiedText } from '@tahti-player/ui';

import type { PublicTrackDetail } from '../../api/types';
import { KeyCell } from '../../components/desktop-library/KeyCell';
import { hasTrackDetailFacts, trackDetailFacts } from './trackDetails';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-foreground-secondary text-xs tracking-wide uppercase">
        {label}
      </dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

export function TrackDetailsBlock({
  detail,
  className,
}: {
  detail: PublicTrackDetail | null | undefined;
  className?: string;
}) {
  const { t } = useTranslation(['web', 'channel']);
  if (!detail) {
    return null;
  }
  const facts = trackDetailFacts(detail);
  if (!hasTrackDetailFacts(facts)) {
    return null;
  }
  const { genres, tags, bpm, musicalKey, license, credits, commentary, venue } =
    facts;

  return (
    <div className={className} data-testid="track-details">
      <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">
        {t('channel:trackDetailsBlock.details')}
      </h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2 text-sm">
        {genres.length > 0 ? (
          <Row
            label={
              genres.length > 1
                ? t('trackDetail.genres')
                : t('trackDetail.genre')
            }
          >
            {genres.join(' · ')}
          </Row>
        ) : null}
        {tags.length > 0 ? (
          <Row
            label={
              tags.length > 1 ? t('trackDetail.tags') : t('trackDetail.tag')
            }
          >
            <ul
              className="flex flex-wrap gap-1.5"
              aria-label={t('trackDetail.tags')}
            >
              {tags.map((tag) => (
                <li key={tag}>
                  <Link to="/search" search={{ tag }}>
                    <Badge variant="pill" color="secondary">
                      #{tag}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {bpm !== null ? (
          <Row label={t('trackDetail.bpm')}>
            <span className="tabular-nums">{bpm}</span>
          </Row>
        ) : null}
        {musicalKey ? (
          <Row label={t('trackDetail.key')}>
            <KeyCell value={musicalKey} />
          </Row>
        ) : null}
        {license ? <Row label={t('trackDetail.licence')}>{license}</Row> : null}
        {credits.length > 0 ? (
          <Row label={t('trackDetail.credits')}>
            <ul className="flex flex-col gap-1">
              {credits.map((credit, index) => (
                <li key={`${credit.role}-${credit.name}-${index}`}>
                  <span className="text-foreground-secondary">
                    {credit.role}
                  </span>{' '}
                  {credit.artistUsername ? (
                    <Link
                      to="/u/$username"
                      params={{ username: credit.artistUsername }}
                      className="text-primary-strong hover:underline"
                    >
                      {credit.name}
                    </Link>
                  ) : (
                    credit.name
                  )}
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {venue ? (
          <Row label={t('trackDetail.recordedAt')}>
            <Link
              to="/v/$slug"
              params={{ slug: venue.slug }}
              className="text-primary-strong hover:underline"
            >
              {venue.name}
            </Link>
          </Row>
        ) : null}
      </dl>
      {commentary ? (
        <div className="mt-6">
          <h3 className="text-foreground-secondary mb-2 text-xs tracking-wide uppercase">
            {t('channel:trackDetailsBlock.artistCommentary')}
          </h3>
          <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
            <LinkifiedText
              text={commentary}
              linkClassName="text-primary-strong inline break-all hover:underline"
            />
          </p>
        </div>
      ) : null}
    </div>
  );
}
