import { CircleDollarSignIcon, PlusIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  Input,
  Textarea,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  createPurchaseTier,
  fetchMyPurchaseTiers,
  fetchStoreSettings,
  setPurchaseTierActive,
  setStoreEnabled,
  type PurchaseTierRow,
} from '../api/purchase-tiers';
import { PageEmpty, PageError, PageLoading } from './PageStates';

function euros(cents: number): string {
  return `€${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function PurchaseTiersEditor({ onChanged }: { onChanged?: () => void }) {
  const { t } = useTranslation(['web', 'studio']);
  const [tiers, setTiers] = useState<PurchaseTierRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('Track');
  const [eurosAmt, setEurosAmt] = useState('5');
  const [description, setDescription] = useState('');
  const [priceOptional, setPriceOptional] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const openCreate = () => {
    setMsg(null);
    setCreateOpen(true);
  };
  const [storeEnabled, setStoreEnabledState] = useState<boolean | null>(null);
  const [savingStore, setSavingStore] = useState(false);

  const [storeError, setStoreError] = useState<string | null>(null);

  const reload = () => {
    void fetchMyPurchaseTiers().then((r) => {
      setTiers(r.data);
      setLoadError(r.meta.source === 'api' ? (r.meta.reason ?? null) : null);
      setLoaded(true);
      onChanged?.();
    });
  };

  const reloadStoreSettings = () => {
    void fetchStoreSettings().then((r) => {
      if (r.ok) {
        setStoreEnabledState(r.storeEnabled);
        setStoreError(null);
      } else {
        setStoreError(r.error);
      }
    });
  };

  useEffect(() => {
    reload();
    reloadStoreSettings();
  }, []);

  const toggleStore = async (next: boolean) => {
    setSavingStore(true);
    setMsg(null);
    const r = await setStoreEnabled(next);
    setSavingStore(false);
    if (!r.ok) {
      setMsg(r.error);
      return;
    }
    setStoreEnabledState(r.storeEnabled);
    onChanged?.();
  };

  const closeCreate = () => {
    setCreateOpen(false);
    setName('Track');
    setEurosAmt('5');
    setDescription('');
    setPriceOptional(false);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {storeEnabled === null && storeError ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourStoreSettings')}
          description={storeError}
          onRetry={reloadStoreSettings}
        />
      ) : null}
      {storeEnabled !== null && (
        <div className="border-border flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
          <div>
            <p className="text-sm font-medium">
              {t('studio:purchaseTiersEditor.showTheStore')}
            </p>
            <p className="text-foreground-secondary text-xs">
              {t('studio:purchaseTiersEditor.turnThisOnAndThe')}
            </p>
          </div>
          <Toggle
            label={t('studio:purchaseTiersEditor.showTheStoreOnYour')}
            checked={storeEnabled}
            disabled={savingStore}
            onChange={(next) => void toggleStore(next)}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-foreground-secondary text-xs">
          {t('studio:tiers.purchaseIntro')}
        </p>
        <Tooltip
          content={t('studio:tiers.newPurchaseTier')}
          side="bottom"
          wrapperClassName="inline-flex"
        >
          <Button
            size="sm"
            onClick={openCreate}
            aria-label={t('studio:tiers.newPurchaseTier')}
          >
            <PlusIcon size={16} aria-hidden className="mr-1.5" />
            {t('studio:tiers.newTier')}
          </Button>
        </Tooltip>
      </div>

      {!loaded ? (
        <PageLoading label={t('loading.loadingTiers')} />
      ) : loadError && tiers.length === 0 ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourPurchaseTiers')}
          description={loadError}
          onRetry={reload}
        />
      ) : tiers.length === 0 ? (
        <PageEmpty
          title={t('empties.noPricesYet')}
          description={t('empties.addAPriceFirstThenChoose')}
          action={
            <Button size="sm" variant="secondary" onClick={openCreate}>
              <PlusIcon size={16} aria-hidden />
              {t('studio:tiers.newTier')}
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {tiers.map((tier) => (
            <li
              key={tier.id}
              className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <div className="font-medium">
                  {tier.name}{' '}
                  <span className="text-foreground-secondary">
                    {tier.priceOptional
                      ? `pay what you want (suggested ${euros(tier.priceCents)})`
                      : euros(tier.priceCents)}
                  </span>
                  {tier.active === false ? (
                    <span className="text-foreground-secondary">
                      {' '}
                      · inactive
                    </span>
                  ) : null}
                </div>
                {tier.description && (
                  <p className="text-foreground-secondary text-xs">
                    {tier.description}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void setPurchaseTierActive(
                    tier.id,
                    tier.active === false,
                  ).then((r) => {
                    if (!r.ok) {
                      setMsg(r.error);
                      return;
                    }
                    reload();
                  });
                }}
              >
                {tier.active === false
                  ? t('studio:purchaseTiersEditorStates.activate')
                  : t('studio:purchaseTiersEditorStates.deactivate')}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {msg && <p className="text-foreground-secondary text-xs">{msg}</p>}

      <Dialog.Root isOpen={createOpen} onClose={closeCreate}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const eurosN = Number(eurosAmt.replace(',', '.'));
            if (!Number.isFinite(eurosN) || eurosN < 0) {
              setMsg(i18n.t('web:batch51.priceAtLeastZero'));
              return;
            }
            if (!name.trim() || busy) {
              return;
            }
            setBusy(true);
            setMsg(null);
            void createPurchaseTier({
              name: name.trim(),
              priceCents: Math.round(eurosN * 100),
              description: description.trim() || undefined,
              priceOptional,
            }).then((r) => {
              setBusy(false);
              if (!r.ok) {
                setMsg(r.error);
                return;
              }
              setMsg(t('studio:purchaseTiersEditorStates.tierCreated'));
              closeCreate();
              reload();
            });
          }}
        >
          <Dialog.Title>
            <span className="inline-flex items-center gap-2">
              <CircleDollarSignIcon size={18} aria-hidden />
              {t('studio:purchaseTiersEditor.newPurchaseTier')}
            </span>
          </Dialog.Title>
          <div className="mt-4 flex flex-col gap-3">
            <Input
              autoComplete="off"
              label={t('studio:purchaseTiersEditor.name')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
            <Input
              label={
                priceOptional
                  ? t('studio:purchaseTiersEditorStates.suggestedPrice')
                  : t('studio:purchaseTiersEditorStates.price')
              }
              value={eurosAmt}
              onChange={(e) => setEurosAmt(e.target.value)}
            />
            <Textarea
              submitOnModEnter
              label={t('studio:purchaseTiersEditor.description')}
              tone="secondary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
            <div className="border-border bg-background-secondary/30 flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
              <span className="font-medium">
                {t('studio:purchaseTiersEditor.payWhatYouWantBuyer')}
              </span>
              <Toggle
                label={t('studio:purchaseTiersEditor.payWhatYouWant')}
                checked={priceOptional}
                onChange={setPriceOptional}
              />
            </div>
          </div>
          <Dialog.Actions>
            <Dialog.Close>
              {t('studio:purchaseTiersEditor.cancel')}
            </Dialog.Close>
            <Button type="submit" disabled={busy || !name.trim()}>
              <PlusIcon size={16} aria-hidden className="mr-1.5" />
              {busy
                ? t('studio:purchaseTiersEditorStates.creating')
                : t('studio:purchaseTiersEditorStates.createTier')}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </div>
  );
}
