import { LockIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink } from '@tahti-player/ui';

import type { TrackAccessGate as Gate } from '../../api/types';

function priceLabel(cents: number | null | undefined, optional: boolean) {
  if (optional) {
    return 'name your price';
  }
  return cents != null ? `€${(cents / 100).toFixed(2)}` : null;
}

export function TrackAccessGate({
  gate,
  artist,
  signedIn,
  priceCents,
  priceOptional = false,
  buyBusy = false,
  onBuy,
  onSignIn,
}: {
  gate: Gate;
  artist: { username: string; displayName: string };
  signedIn: boolean;
  priceCents?: number | null;
  priceOptional?: boolean;
  buyBusy?: boolean;
  onBuy?: () => void;
  onSignIn: () => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const purchase = gate.reason === 'PURCHASE';
  const price = purchase ? priceLabel(priceCents, priceOptional) : null;
  const canBuy = purchase && Boolean(gate.tierId) && Boolean(onBuy);
  const subscribeLink = (
    <ButtonLink
      to="/subscribe/$username"
      params={{ username: artist.username }}
      size="sm"
      variant={signedIn && !canBuy ? 'default' : 'secondary'}
    >
      {purchase
        ? t('channel:trackAccessGateStates.subscribeInstead')
        : t('channel:trackAccessGateStates.subscribeToListen')}
    </ButtonLink>
  );

  return (
    <div
      role="region"
      aria-label={
        purchase
          ? t('channel:trackAccessGateStates.buyToListen')
          : t('channel:trackAccessGateStates.fanSubscribersOnly')
      }
      data-testid="track-access-gate"
      className="flex flex-col gap-3 rounded-lg bg-black/45 p-5 backdrop-blur-md"
    >
      <div className="flex items-center gap-2 text-base font-semibold">
        <LockIcon size={16} aria-hidden />
        {purchase
          ? t('channel:trackAccessGateStates.buyToListen')
          : t('channel:trackAccessGateStates.fanSubscribersOnly')}
      </div>
      <p className="text-sm text-white/75">
        {purchase
          ? price
            ? t('trackPageBatch31.buyOrSubscribeWithPrice', {
                price,
                name: artist.displayName,
              })
            : t('trackPageBatch31.buyOrSubscribe', { name: artist.displayName })
          : t('trackPageBatch31.sharedWithFans', { name: artist.displayName })}
        {signedIn ? '' : ` ${t('trackPageBatch31.signInIfYouHaveAccess')}`}
      </p>
      <div className="flex flex-wrap gap-2">
        {signedIn ? null : (
          <Button size="sm" variant="default" onClick={onSignIn}>
            {t('channel:trackAccessGate.signInToListen')}
          </Button>
        )}
        {signedIn && canBuy ? (
          <Button
            size="sm"
            variant="default"
            disabled={buyBusy}
            onClick={onBuy}
          >
            {buyBusy
              ? t('channel:trackAccessGateStates.buying')
              : t('channel:trackAccessGateStates.buyThisTrack')}
          </Button>
        ) : null}
        {subscribeLink}
      </div>
    </div>
  );
}
