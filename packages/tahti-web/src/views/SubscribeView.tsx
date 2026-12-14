import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Alert, Button, Checkbox, ClampedText } from '@tahti-player/ui';

import {
  fetchFanTiers,
  fetchMySubscriptions,
  startFanSubscribe,
} from '../api/client';
import type { FanSubscriptionRow, FanTiersResponse } from '../api/types';
import { CurrentFanSubscriptionCard } from '../components/CurrentFanSubscriptionCard';
import { EntitySocialHeader } from '../components/EntitySocialHeader';
import { PageBackLink } from '../components/PageBackLink';
import { PageEmpty, PageError, PageLoading } from '../components/PageStates';
import { resolveArtworkVisualizerPreset } from '../lib/artworkVisualizer';
import type { FanCheckoutReturn } from '../lib/fanCheckoutReturn';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { syncDocumentMetadata } from '../lib/seo';
import { assignStripeRedirectUrl } from '../lib/stripeRedirect';
import { apiResult, useSnapshotFetch } from '../lib/useSnapshotFetch';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

function formatEur(cents: number) {
  return `€${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function activeSubscriptionTo(
  rows: FanSubscriptionRow[],
  username: string,
): FanSubscriptionRow | null {
  const target = username.toLowerCase();
  return (
    rows.find(
      (row) =>
        row.state === 'ACTIVE' && row.artist.username.toLowerCase() === target,
    ) ?? null
  );
}

export function SubscribeView({
  username,
  checkoutReturn = null,
}: {
  username: string;
  checkoutReturn?: FanCheckoutReturn;
}) {
  const { t } = useTranslation(['web', 'account']);
  // Prices must be current before checkout: the saved tiers only fill the
  // page while they refresh, Subscribe waits for the fresh ones, and a failed
  // refresh shows the error.
  const tiers = useSnapshotFetch<{
    tiers: FanTiersResponse | null;
    mock: boolean;
  }>(`fan-tiers:${username}`, async () => {
    const res = await fetchFanTiers(username);
    return { tiers: apiResult(res), mock: res.meta.source === 'mock' };
  });
  const data = tiers.data?.tiers ?? null;
  const { loading, refreshing, error: loadError, retry } = tiers;
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [current, setCurrent] = useState<FanSubscriptionRow | null>(null);
  const [immediateStart, setImmediateStart] = useState(false);
  const user = useAuthStore((s) => s.user);

  const artistName = data?.artist.displayName;
  useEffect(() => {
    if (artistName) {
      syncDocumentMetadata(window.location.pathname, {
        title: t('account:subscribeViewLabels.subscribeToNameTahti', {
          name: artistName,
        }),
      });
    }
  }, [artistName, t]);

  const reloadCurrent = () =>
    fetchMySubscriptions().then((res) =>
      setCurrent(activeSubscriptionTo(res.data, username)),
    );

  useEffect(() => {
    if (!user) {
      setCurrent(null);
      return;
    }
    let cancelled = false;
    void fetchMySubscriptions().then((res) => {
      if (!cancelled) {
        setCurrent(activeSubscriptionTo(res.data, username));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, username]);

  if (loading) {
    return <PageLoading label={t('loading.loadingTiers')} />;
  }

  if (loadError) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadSubscriptionTiers')}
        description={loadError}
        onRetry={retry}
      />
    );
  }

  if (!data) {
    return (
      <PageEmpty
        title={t('empties.artistNotFound')}
        description={t('empties.thisArtistMayHaveBeenRemoved')}
      />
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageBackLink
        to="/u/$username"
        params={{ username }}
        label={`@${username}`}
      />

      <EntitySocialHeader
        title={t('account:subscribeViewLabels.subscribeToDisplayname', {
          displayName: data.artist.displayName,
        })}
        imageUrl={
          data.artist.avatarUrl ?? placeholderArtworkUrl(data.artist.username)
        }
        roundImage
        subtitle={`@${data.artist.username}`}
        description={
          data.artist.bio ? (
            <ClampedText className="whitespace-pre-wrap">
              {data.artist.bio}
            </ClampedText>
          ) : (
            <p>{t('account:subscribeView.supportThisArtistOnTahti')}</p>
          )
        }
        visualizerPreset={resolveArtworkVisualizerPreset(data.artist.username)}
        artworkUrlForVisualizer={data.artist.avatarUrl}
        data-testid="subscribe-social-header"
      />

      {checkoutReturn === 'subscribed' && (
        <Alert
          tone="success"
          title={t('account:subscribeView.thanksForSubscribing')}
        >
          {t('account:subscribeViewBatch30.supportGoesStraightTo', {
            name: data.artist.displayName,
          })}
        </Alert>
      )}
      {checkoutReturn === 'canceled' && (
        <Alert
          tone="neutral"
          title={t('account:subscribeView.checkoutCancelled')}
        >
          {t('account:subscribeView.youHavenTBeenCharged')}
        </Alert>
      )}

      {current ? (
        <CurrentFanSubscriptionCard subscription={current} />
      ) : (
        <>
          <h2 className="font-display text-xl font-bold tracking-tight">
            {t('account:subscribeViewLabels.subscribeToDisplayname', {
              displayName: data.artist.displayName,
            })}
          </h2>

          {!data.paymentsReady && !tiers.data?.mock && (
            <p className="text-foreground-secondary text-sm">
              {t('account:subscribeView.thisArtistIsnTSet')}
            </p>
          )}

          {!user && (
            <div className="border-border bg-background-secondary flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-sm">
              <p className="min-w-0 flex-1 basis-48">
                {t('account:subscribeView.logInOrJoinTahti')}
              </p>
              <div className="flex gap-2">
                <Button
                  size="xs"
                  onClick={() => useAuthModalStore.getState().open('login')}
                >
                  {t('account:subscribeView.logIn')}
                </Button>
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => useAuthModalStore.getState().open('join')}
                >
                  {t('account:subscribeView.join')}
                </Button>
              </div>
            </div>
          )}

          {note && <p className="text-foreground-secondary text-sm">{note}</p>}

          {data.tiers.length > 0 && (
            <div className="border-border flex flex-col gap-2 rounded-lg border p-4 text-sm">
              <p className="text-foreground-secondary">
                {t('account:subscribeView.billingTerms')}{' '}
                <Link to="/terms" className="text-primary-strong underline">
                  {t('account:subscribeView.termsLink')}
                </Link>
              </p>
              <Checkbox
                checked={immediateStart}
                onChange={setImmediateStart}
                label={t('account:subscribeView.immediateStartConsent')}
              />
            </div>
          )}

          {data.tiers.length === 0 ? (
            <PageEmpty title={t('empties.noFanTiers')} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {data.tiers.map((tier) => (
                <div
                  key={tier.id}
                  className="border-border bg-background flex flex-col gap-3 rounded-lg border p-4"
                >
                  <div>
                    <div className="font-display text-lg font-bold">
                      {tier.name}
                    </div>
                    <div className="text-primary-strong text-sm font-semibold">
                      {t('account:subscribeViewBatch30.pricePerMonth', {
                        price: formatEur(tier.amountCents),
                      })}
                    </div>
                  </div>
                  {tier.description && (
                    <p className="text-foreground-secondary text-sm">
                      {tier.description}
                    </p>
                  )}
                  {tier.perks && tier.perks.length > 0 && (
                    <ul className="text-foreground-secondary list-inside list-disc text-xs">
                      {tier.perks.map((perk) => (
                        <li key={perk}>{perk}</li>
                      ))}
                    </ul>
                  )}
                  <Button
                    size="sm"
                    disabled={
                      busyTier === tier.id ||
                      refreshing ||
                      (Boolean(user) && !immediateStart)
                    }
                    onClick={() => {
                      if (!user) {
                        useAuthModalStore.getState().open('login');
                        return;
                      }
                      setBusyTier(tier.id);
                      setNote(null);
                      void startFanSubscribe(
                        username,
                        tier.id,
                        immediateStart,
                      ).then((res) => {
                        setBusyTier(null);
                        if (!res.ok) {
                          setNote(res.error);
                          return;
                        }
                        if ('checkoutUrl' in res) {
                          if (!assignStripeRedirectUrl(res.checkoutUrl)) {
                            setNote(
                              t(
                                'account:subscribeViewStates.checkoutNotStripe',
                              ),
                            );
                            return;
                          }
                          setNote(
                            t(
                              'account:subscribeViewStates.takingYouToCheckout',
                            ),
                          );
                          return;
                        }
                        setNote(res.message);
                        void reloadCurrent();
                      });
                    }}
                  >
                    {busyTier === tier.id
                      ? t('account:subscribeViewStates.starting')
                      : t('account:subscribeViewStates.subscribe')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
