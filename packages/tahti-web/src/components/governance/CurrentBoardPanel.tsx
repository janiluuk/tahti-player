import { ShieldCheckIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { InlineLoader } from '@tahti-player/ui';

import {
  BOARD_ROLE_LABEL_KEYS,
  fetchCurrentBoard,
  type BoardSeat,
} from '../../api/governance-board';
import { ListingDate } from '../ListingDate';
import { PageEmpty, PageError } from '../PageStates';
import { GovernancePanel } from './GovernancePanel';

/** Who sits on the board today, chair first (GET /api/v1/governance/board). */
export function CurrentBoardPanel() {
  const { t } = useTranslation(['web', 'governance']);
  const [seats, setSeats] = useState<BoardSeat[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetchCurrentBoard().then((result) => {
      if (cancelled) {
        return;
      }
      setSeats(result.data);
      setLoadError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <GovernancePanel
      title={t('governance:currentBoardPanel.board')}
      icon={ShieldCheckIcon}
    >
      {seats === null ? (
        <InlineLoader
          label={t('governance:currentBoardPanel.loadingTheBoard')}
        />
      ) : loadError ? (
        <PageError
          title={t('loadErrors.couldNotLoadTheBoard')}
          description={loadError}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : seats.length === 0 ? (
        <PageEmpty title={t('empties.noBoardTerms')} />
      ) : (
        <ul className="divide-border divide-y">
          {seats.map((seat) => (
            <li key={seat.id} className="py-2 text-sm first:pt-0 last:pb-0">
              <span className="font-medium">{seat.displayName}</span>
              {seat.username ? (
                <span className="text-foreground-secondary ml-2 text-xs">
                  @{seat.username}
                </span>
              ) : null}
              <div className="text-foreground-secondary mt-0.5 text-xs">
                {t(BOARD_ROLE_LABEL_KEYS[seat.role])} · since{' '}
                <ListingDate value={seat.termStart} />
                {seat.termEnd ? (
                  <>
                    {', until '}
                    <ListingDate value={seat.termEnd} />
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </GovernancePanel>
  );
}
