import 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Box,
  SectionTitle,
  StatChip,
  ViewShell,
} from '@tahti-player/ui';

import { fetchPublicGovernanceMotions } from '../api/client';
import type { PublicGovernanceMotion } from '../api/types';
import { ListingDate } from '../components/ListingDate';
import { PageBackLink } from '../components/PageBackLink';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../components/PageStates';
import { isPlausiblePublicName } from '../lib/publicDisplayName';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';

export function PublicGovernanceHistoryView() {
  const { t } = useTranslation(['web', 'governance']);
  const snapshot = useSnapshotFetch<PublicGovernanceMotion[]>(
    'public-governance-history',
    async () =>
      apiResult(await fetchPublicGovernanceMotions()).filter((motion) => {
        const title = motion.title?.trim();
        return !title || isPlausiblePublicName(title);
      }),
  );
  const motions = snapshot.data ?? [];
  const { loading, error: loadError, retry } = snapshot;

  return (
    <div className="flex w-full flex-col gap-4">
      <PageBackLink
        to="/governance"
        label={t('governanceMembersView.governance')}
      />
      <ViewShell
        title={t(
          'governance:publicGovernanceHistoryViewText.governanceHistory',
        )}
        classes={{ root: 'px-0 pt-0', content: 'gap-6' }}
      >
        {!loading && motions.length > 0 && (
          <StatChip
            value={motions.length}
            label={t('governance:governancePublic.closedMotions')}
          />
        )}

        {loading ? (
          <PageLoading
            label={t('governance:governancePublic.historyLoading')}
          />
        ) : loadError && motions.length === 0 ? (
          <PageError
            title={t('governance:governancePublic.historyLoadError')}
            description={loadError}
            onRetry={() => {
              retry();
            }}
          />
        ) : motions.length === 0 ? (
          <PageEmpty title={t('governance:governancePublic.noClosedMotions')} />
        ) : (
          <div className="flex flex-col gap-4">
            {loadError ? (
              <PageErrorBanner
                title={t('governance:governancePublic.historyRefreshError')}
                description={loadError}
                onRetry={() => {
                  retry();
                }}
              />
            ) : null}
            {motions.map((motion) => (
              <Box
                key={motion.id}
                variant="tertiary"
                className="flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <SectionTitle
                      title={motion.title}
                      wrap
                      className="font-display"
                    />
                    <p className="text-foreground-secondary mt-1 text-xs">
                      {t(
                        'governance:publicGovernanceHistoryViewBatch33.proposedByClosed',
                        {
                          name: motion.proposer,
                        },
                      )}{' '}
                      <ListingDate value={motion.closedAt} />
                    </p>
                  </div>
                  <Badge variant="pill" color="secondary">
                    {t('governance:governancePublic.closed')}
                  </Badge>
                </div>
                <p className="text-sm">{motion.description}</p>
                <p className="text-foreground-secondary text-xs">
                  {t(
                    'governance:publicGovernanceHistoryViewBatch33.voteTally',
                    {
                      yes: motion.voteFor,
                      no: motion.voteAgainst,
                      abstain: motion.voteAbstain,
                    },
                  )}
                </p>
              </Box>
            ))}
          </div>
        )}
      </ViewShell>
    </div>
  );
}
