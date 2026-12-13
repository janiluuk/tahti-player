import { useCallback, useEffect, useState } from 'react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Badge } from '@tahti-player/ui';

import {
  fetchGovernanceLegalHolds,
  type GovernanceLegalHold,
  type LegalHoldKind,
} from '../../../../api/admin/admin-governance-legal-holds';
import { ListingDate } from '../../../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';

const KIND_LABEL_KEYS: Record<
  LegalHoldKind,
  ParseKeys<['web', 'admin', 'governance']>
> = {
  MEETING: 'governance:motionMeetingLinkControl.meeting',
  DOCUMENT: 'admin:uiStringsBatch41.legalHoldDocument',
  RESOLUTION: 'admin:uiStringsBatch41.legalHoldResolution',
  ANNUAL_REPORT: 'admin:agmTabMore.annualReport',
};

/** Everything under a legal hold, in one place. Held records are not
 * regenerated, corrected, archived or deleted until released where they live. */
export function LegalHoldsPanel() {
  const { t } = useTranslation(['web', 'admin', 'governance']);
  const [holds, setHolds] = useState<GovernanceLegalHold[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchGovernanceLegalHolds();
    setHolds(result.data);
    setLoadError(
      result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StudioPanel title={t('admin:legalHoldsPanel.legalHolds')}>
      {holds === null ? (
        <PageLoading label={t('admin:loading.loadingLegalHolds')} />
      ) : loadError && holds.length === 0 ? (
        <PageError
          title={t('admin:loadErrors.couldNotLoadLegalHolds')}
          description={loadError}
          onRetry={() => {
            setHolds(null);
            void load();
          }}
        />
      ) : holds.length === 0 ? (
        <PageEmpty title={t('admin:empties.nothingIsOnLegalHold')} />
      ) : (
        <ul className="divide-border divide-y">
          {holds.map((hold) => (
            <li
              key={`${hold.kind}:${hold.id}`}
              className="flex flex-col gap-1 py-2 text-sm first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="pill" color="secondary">
                  {t(KIND_LABEL_KEYS[hold.kind])}
                </Badge>
                <span className="font-medium">{hold.title}</span>
              </div>
              <p className="text-foreground-secondary text-xs">
                {t('admin:legalHoldsPanel.heldSince')}{' '}
                <ListingDate value={hold.legalHoldAt} />
                {hold.legalHoldReason ? ` · ${hold.legalHoldReason}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </StudioPanel>
  );
}
