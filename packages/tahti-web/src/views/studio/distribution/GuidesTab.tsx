import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ExternalLink, SelectableTiles } from '@tahti-player/ui';

import {
  collectingSocietyPointers,
  DISCOGS_SUBMIT_URL,
  discogsGuideSteps,
  guideTiles,
  MUSICBRAINZ_SUBMIT_URL,
  musicbrainzGuideSteps,
  POST_RELEASE_CLAIM_LINKS,
} from './distribution-content';
import { GuideDetail } from './GuideDetail';

export function GuidesTab() {
  const { t } = useTranslation(['web', 'studio']);
  const [selectedGuide, setSelectedGuide] = useState('musicbrainz');
  return (
    <div className="flex flex-col gap-4 text-xs">
      <SelectableTiles
        aria-label={t('studio:distributionGuides.distributionGuides')}
        items={guideTiles(t)}
        selected={selectedGuide}
        onChange={setSelectedGuide}
        layout="centered"
        className="sm:grid-cols-2 lg:grid-cols-4"
      />
      {selectedGuide === 'musicbrainz' && (
        <GuideDetail
          title="MusicBrainz"
          steps={musicbrainzGuideSteps(t)}
          href={MUSICBRAINZ_SUBMIT_URL}
          linkLabel={t('studio:guidesTabBatch30.openMusicBrainzEditor')}
        />
      )}
      {selectedGuide === 'discogs' && (
        <GuideDetail
          title="Discogs"
          steps={discogsGuideSteps(t)}
          href={DISCOGS_SUBMIT_URL}
          linkLabel={t('studio:guidesTabBatch30.searchDiscogs')}
        />
      )}
      {selectedGuide === 'upc' && (
        <GuideDetail
          title="UPC / EAN"
          steps={[
            t('studio:guidesTabBatch30.upcStepBarcode'),
            t('studio:guidesTabBatch30.upcStepSave'),
            t('studio:guidesTabBatch30.upcStepIsrc'),
          ]}
        />
      )}
      {selectedGuide === 'automation' && (
        <GuideDetail
          title={t('studio:distributionGuides.automation')}
          steps={[
            t('studio:guidesTabBatch30.automationStepExport'),
            t('studio:guidesTabBatch30.automationStepPrefill'),
            t('studio:guidesTabBatch30.automationStepDelivery'),
          ]}
        />
      )}
      <div>
        <p className="mb-1 font-medium">
          {t('studio:distributionGuides.postReleaseClaimLinks')}
        </p>
        <ul className="list-inside list-disc">
          {POST_RELEASE_CLAIM_LINKS.map((link) => (
            <li key={link.id}>
              <ExternalLink href={link.url}>{link.label}</ExternalLink>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-1 font-medium">
          {t('studio:distributionGuides.collectingSocieties')}
        </p>
        <ul className="list-inside list-disc">
          {collectingSocietyPointers(t).map((society) => (
            <li key={society.id}>
              <ExternalLink href={society.url}>{society.label}</ExternalLink>
              <span className="text-foreground-secondary">
                {' '}
                ({society.region}) — {society.hint}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
