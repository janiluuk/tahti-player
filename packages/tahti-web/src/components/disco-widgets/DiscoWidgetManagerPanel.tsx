import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, Puzzle, Settings2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  FilePicker,
  ImageReveal,
  InlineError,
  Input,
  PluginStoreItem,
  SegmentedControl,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import { logoUrlOf, type ChannelBlockWidth } from '../../api/channel-blocks';
import {
  createDiscoWidgetInstall,
  fetchDiscoWidgetInstalls,
  fetchDiscoWidgetStore,
  patchDiscoWidgetInstall,
  removeDiscoWidgetInstall,
  type DiscoWidgetInstallView,
  type DiscoWidgetScope,
  type DiscoWidgetStoreItem,
} from '../../api/disco-widgets';
import { uploadUserMediaFile } from '../../api/user-media';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../../lib/imageUploadContentType';
import { toastWithUndo } from '../../lib/undoToast';
import { webT } from '../../lib/webT';
import { ConfirmDialog } from '../ConfirmDialog';
import { useImageCrop } from '../imageSlot/useImageCrop';
import { PageEmpty, PageLoading } from '../PageStates';
import { useChannelAddonBlocks } from './useChannelAddonBlocks';

function widthOptions(
  t: TFunction<['web', 'channel', 'discover']>,
): { id: ChannelBlockWidth; label: string }[] {
  return [
    { id: 'FULL', label: t('discover:discoWidgetManagerPanelLeftovers.full') },
    { id: 'HALF', label: t('discover:discoWidgetManagerPanelLeftovers.half') },
    {
      id: 'THIRD',
      label: t('discover:discoWidgetManagerPanelLeftovers.third'),
    },
  ];
}

export function DiscoWidgetManagerPanel({
  scope,
  description,
  compact = false,
}: {
  scope: DiscoWidgetScope;
  /** Omit when the caller already shows an equivalent description above
   * this panel (e.g. the Add-ons category body). */
  description?: string;
  compact?: boolean;
}) {
  const { t } = useTranslation(['web', 'channel', 'listen', 'discover']);
  const [widgets, setWidgets] = useState<DiscoWidgetStoreItem[]>([]);
  const { cropImage, cropDialog } = useImageCrop();
  const [installs, setInstalls] = useState<DiscoWidgetInstallView[]>([]);
  const [loading, setLoading] = useState(true);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const storeSearchRef = useRef<HTMLInputElement>(null);
  const [configuringId, setConfiguringId] = useState<string | null>(null);
  const layout = useChannelAddonBlocks(scope === 'ARTIST');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void Promise.all([
      fetchDiscoWidgetStore(scope),
      fetchDiscoWidgetInstalls(scope),
    ]).then(([store, mine]) => {
      if (cancelled) {
        return;
      }
      setWidgets(store.data);
      setInstalls(mine.data);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const installedWidgetIds = useMemo(
    () => new Set(installs.map((install) => install.widget.id)),
    [installs],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return widgets;
    }
    return widgets.filter(
      (widget) =>
        widget.name.toLowerCase().includes(q) ||
        widget.description.toLowerCase().includes(q) ||
        widget.authorName.toLowerCase().includes(q),
    );
  }, [widgets, search]);

  async function handleInstall(widgetId: string) {
    setError(null);
    setInstallingId(widgetId);
    const result = await createDiscoWidgetInstall(scope, widgetId);
    setInstallingId(null);
    if (result.error || !result.data) {
      setError(result.error ?? i18n.t('web:batch55.failedToInstall'));
      return;
    }
    setInstalls((prev) => [...prev, result.data]);
    const layoutError = await layout.place(result.data.id, [
      ...installs.map((install) => install.id),
      result.data.id,
    ]);
    if (layoutError) {
      setError(layoutError);
    }
  }

  async function handleWidth(id: string, width: ChannelBlockWidth) {
    setError(null);
    setPendingId(id);
    const layoutError = await layout.setWidth(
      id,
      width,
      installs.map((install) => install.id),
    );
    setPendingId(null);
    if (layoutError) {
      setError(layoutError);
    }
  }

  async function handleToggle(id: string, enabled: boolean) {
    setError(null);
    setPendingId(id);
    const result = await patchDiscoWidgetInstall(scope, id, { enabled });
    setPendingId(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setInstalls((prev) =>
      prev.map((install) =>
        install.id === id ? { ...install, enabled } : install,
      ),
    );
  }

  async function handleMove(id: string, direction: 'up' | 'down') {
    const index = installs.findIndex((install) => install.id === id);
    const swapWith = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= installs.length) {
      return;
    }
    const a = installs[index];
    const b = installs[swapWith];
    if (!a || !b) {
      return;
    }
    setError(null);
    setPendingId(id);
    const [resA, resB] = await Promise.all([
      patchDiscoWidgetInstall(scope, a.id, { position: b.position }),
      patchDiscoWidgetInstall(scope, b.id, { position: a.position }),
    ]);
    if (resA.error || resB.error) {
      setPendingId(null);
      setError(
        resA.error ?? resB.error ?? i18n.t('web:batch57.failedToReorder'),
      );
      return;
    }
    const order = installs.map((install) => install.id);
    order[index] = b.id;
    order[swapWith] = a.id;
    const layoutError = await layout.reorder(order);
    setPendingId(null);
    if (layoutError) {
      setError(layoutError);
    }
    setInstalls((prev) => {
      const next = [...prev];
      next[index] = { ...a, position: b.position };
      next[swapWith] = { ...b, position: a.position };
      return next.sort((x, y) => x.position - y.position);
    });
  }

  async function handleAddLogo(files: readonly File[]) {
    const picked = files[0];
    if (!picked) {
      return;
    }
    setError(null);
    const file = await cropImage(picked, 'logo');
    if (!file) {
      return;
    }
    const uploaded = await uploadUserMediaFile(file);
    if (!uploaded.ok) {
      setError(uploaded.error);
      return;
    }
    const placed = await layout.addLogo({
      assetId: uploaded.data.id,
      url: uploaded.data.url,
    });
    if (placed.error || !placed.block) {
      setError(placed.error ?? i18n.t('web:batch54.couldNotPlaceLogo'));
      return;
    }
    const blockId = placed.block.id;
    toastWithUndo(i18n.t('web:batch56.logoAdded'), {
      undo: async () => {
        const removed = await layout.removeBlock(blockId);
        return removed ? { ok: false, error: removed } : { ok: true };
      },
      undoneMessage: i18n.t('web:batch56.logoRemoved'),
    });
  }

  async function handleLogoWidth(id: string, width: ChannelBlockWidth) {
    setError(null);
    const layoutError = await layout.setBlockWidth(id, width);
    if (layoutError) {
      setError(layoutError);
    }
  }

  async function handleRemoveLogo(id: string) {
    setError(null);
    const layoutError = await layout.removeBlock(id);
    if (layoutError) {
      setError(layoutError);
    }
  }

  async function handleRemove(id: string) {
    setError(null);
    setPendingId(id);
    const result = await removeDiscoWidgetInstall(scope, id);
    setPendingId(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setInstalls((prev) => prev.filter((install) => install.id !== id));
    const layoutError = await layout.unplace(id);
    if (layoutError) {
      setError(layoutError);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {description && (
        <p className="text-foreground-secondary text-sm">{description}</p>
      )}
      {loading ? (
        <PageLoading label={t('loading.loadingWidgets')} />
      ) : (
        <>
          {scope === 'ARTIST' ? (
            <div className="flex flex-col gap-3">
              {layout.blocks
                .filter((block) => block.type === 'LOGO')
                .map((block) => {
                  const url = logoUrlOf(block);
                  return (
                    <div
                      key={block.id}
                      className="border-border flex flex-col gap-3 rounded-lg border p-3"
                    >
                      {url ? (
                        <ImageReveal
                          src={url}
                          alt=""
                          className="h-16 w-fit max-w-full"
                          imgClassName="object-contain"
                        />
                      ) : null}
                      <SegmentedControl
                        aria-label={t(
                          'listen:discoWidgetManager.widthOfThisLogoOn',
                        )}
                        value={block.width}
                        onChange={(width) =>
                          void handleLogoWidth(block.id, width)
                        }
                        options={widthOptions(t)}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleRemoveLogo(block.id)}
                      >
                        {t('listen:discoWidgetManager.removeLogo')}
                      </Button>
                    </div>
                  );
                })}
              <FilePicker
                accept={IMAGE_UPLOAD_ACCEPT_ATTR}
                labels={{
                  title: t(
                    'discover:discoWidgetManagerPanelFields.addALogoBlock',
                  ),
                  description: t('uiStringsBatch41.logoBlockDescription'),
                  browse: t('channel:profileLogoSectionStates.chooseImage'),
                }}
                onFiles={(files) => void handleAddLogo(files)}
              />
              {cropDialog}
            </div>
          ) : null}
          {installs.length === 0 ? (
            <PageEmpty
              title={t('empties.nothingInstalledYet')}
              description={t('empties.addOneFromTheStoreBelow')}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    storeSearchRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                    storeSearchRef.current?.focus({ preventScroll: true });
                  }}
                >
                  <Puzzle size={16} aria-hidden />
                  {t('emptyActions.browseAddons')}
                </Button>
              }
            />
          ) : (
            <div
              className={
                compact ? 'grid gap-3 sm:grid-cols-2' : 'flex flex-col gap-3'
              }
            >
              {installs.map((install, index) => {
                const isPending = pendingId === install.id;
                return (
                  <PluginStoreItem
                    key={install.id}
                    name={install.widget.name}
                    author={install.widget.authorName}
                    description={install.widget.description}
                    version={install.widget.currentVersion}
                    categories={install.enabled ? ['Enabled'] : ['Disabled']}
                    isInstalled
                    onInstall={() => undefined}
                    labels={{ installed: 'Installed' }}
                    accessory={
                      <div className="flex flex-wrap items-center gap-2">
                        <Tooltip
                          content={t('listen:discoWidgetManager.moveUp')}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="secondary"
                            disabled={isPending || index === 0}
                            onClick={() => void handleMove(install.id, 'up')}
                            aria-label={t('listen:discoWidgetManager.moveUp')}
                          >
                            <ArrowUp size={15} aria-hidden />
                          </Button>
                        </Tooltip>
                        <Tooltip
                          content={t('listen:discoWidgetManager.moveDown')}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="secondary"
                            disabled={
                              isPending || index === installs.length - 1
                            }
                            onClick={() => void handleMove(install.id, 'down')}
                            aria-label={t('listen:discoWidgetManager.moveDown')}
                          >
                            <ArrowDown size={15} aria-hidden />
                          </Button>
                        </Tooltip>
                        {compact ? null : (
                          <Tooltip
                            content={t(
                              'listen:discoWidgetManager.configureWidget',
                            )}
                            side="top"
                          >
                            <Button
                              size="icon-sm"
                              variant="secondary"
                              disabled={isPending}
                              onClick={() => setConfiguringId(install.id)}
                              aria-label={t(
                                'discover:discoWidgetManagerPanelLabels.configureName',
                                { name: install.widget.name },
                              )}
                            >
                              <Settings2 size={15} aria-hidden />
                            </Button>
                          </Tooltip>
                        )}
                        {scope === 'ARTIST' ? (
                          <SegmentedControl
                            aria-label={t(
                              'discover:discoWidgetManagerPanelLabels.widthOfNameOnYour',
                              { name: install.widget.name },
                            )}
                            options={widthOptions(t)}
                            value={layout.widthOf(install.id)}
                            onChange={(width) =>
                              void handleWidth(install.id, width)
                            }
                          />
                        ) : null}
                        <Toggle
                          label={t('listen:discoWidgetManager.enabled')}
                          checked={install.enabled}
                          disabled={isPending}
                          onChange={(checked) =>
                            void handleToggle(install.id, checked)
                          }
                        />
                        <Button
                          size="sm"
                          variant="text"
                          disabled={isPending}
                          onClick={() => setPendingRemoveId(install.id)}
                        >
                          {t('listen:discoWidgetManager.remove')}
                        </Button>
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold tracking-wide uppercase">
              {t('listen:discoWidgetManager.browseTheStore')}
            </h3>
            <Input
              ref={storeSearchRef}
              enterKeyHint="search"
              type="search"
              placeholder={t('listen:discoWidgetManager.searchWidgets')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t('listen:discoWidgetManager.searchDiscoWidgets')}
            />
            <p className="text-foreground-secondary text-xs">
              Don&apos;t see what you need? Anyone can build a widget —{' '}
              <Link
                to="/help/$slug"
                params={{ slug: 'disco-widgets' }}
                className="underline-offset-2 hover:underline"
              >
                learn how to submit your own
              </Link>
              .
            </p>
            {filtered.length === 0 ? (
              <PageEmpty
                title={
                  widgets.length === 0
                    ? t(
                        'discover:discoWidgetManagerPanelStates.noWidgetsAvailable',
                      )
                    : t(
                        'discover:discoWidgetManagerPanelStates.noMatchingWidgets',
                      )
                }
                description={
                  widgets.length === 0
                    ? t(
                        'discover:discoWidgetManagerPanelStates.nothingInThisStoreYet',
                      )
                    : t(
                        'discover:discoWidgetManagerPanelStates.tryADifferentSearch',
                      )
                }
                action={
                  widgets.length > 0 ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSearch('')}
                    >
                      {t('listen:discoWidgetManager.clearSearch')}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div
                className={
                  compact ? 'grid gap-3 sm:grid-cols-2' : 'flex flex-col gap-3'
                }
              >
                {filtered.map((widget) => (
                  <PluginStoreItem
                    key={widget.id}
                    icon={
                      widget.iconUrl ? (
                        <ImageReveal
                          src={widget.iconUrl}
                          alt=""
                          className="size-full"
                        />
                      ) : undefined
                    }
                    name={widget.name}
                    author={widget.authorName}
                    description={widget.description}
                    categories={widget.categories}
                    version={widget.currentVersion}
                    isInstalled={installedWidgetIds.has(widget.id)}
                    isInstalling={installingId === widget.id}
                    onInstall={() => void handleInstall(widget.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
      {error ? <InlineError>{error}</InlineError> : null}
      <Dialog.Root
        isOpen={configuringId !== null}
        onClose={() => setConfiguringId(null)}
      >
        <Dialog.Title>
          {t('listen:discoWidgetManager.configureWidget')}
        </Dialog.Title>
        <Dialog.Description>
          {t('listen:discoWidgetManager.chooseWhetherThisWidgetIs')}
        </Dialog.Description>
        {configuringId
          ? (() => {
              const install = installs.find(
                (candidate) => candidate.id === configuringId,
              );
              if (!install) {
                return null;
              }
              const installIndex = installs.indexOf(install);
              const isPending = pendingId === install.id;
              return (
                <div className="flex flex-col gap-3">
                  <p className="font-semibold">{install.widget.name}</p>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-foreground-secondary">
                      {t('listen:discoWidgetManager.showThisWidgetOnListen')}
                    </span>
                    <Toggle
                      label={t(
                        'listen:discoWidgetManager.showThisWidgetOnListen',
                      )}
                      checked={install.enabled}
                      disabled={isPending}
                      onChange={(checked) =>
                        void handleToggle(install.id, checked)
                      }
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={isPending || installIndex === 0}
                      onClick={() => void handleMove(install.id, 'up')}
                    >
                      <ArrowUp size={15} aria-hidden />
                      {t('listen:discoWidgetManager.moveEarlier')}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={
                        isPending || installIndex === installs.length - 1
                      }
                      onClick={() => void handleMove(install.id, 'down')}
                    >
                      <ArrowDown size={15} aria-hidden />
                      {t('listen:discoWidgetManager.moveLater')}
                    </Button>
                  </div>
                </div>
              );
            })()
          : null}
        <Dialog.Actions>
          <Dialog.Close>{t('listen:discoWidgetManager.done')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
      <ConfirmDialog
        isOpen={pendingRemoveId !== null}
        destructive
        title={
          pendingRemoveId
            ? webT()('a11yNamed.removeQuestion', {
                name:
                  installs.find((install) => install.id === pendingRemoveId)
                    ?.widget.name ?? 'this widget',
              })
            : 'Remove widget?'
        }
        description={t('listen:discoWidgetManager.itLeavesThisPageYou')}
        confirmLabel={t('listen:discoWidgetManager.remove')}
        onCancel={() => setPendingRemoveId(null)}
        onConfirm={() => {
          const id = pendingRemoveId;
          if (!id) {
            return;
          }
          setPendingRemoveId(null);
          void handleRemove(id);
        }}
      />
    </div>
  );
}
