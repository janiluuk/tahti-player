import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  PlusIcon,
  Wand2Icon,
  XIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Card,
  CardGrid,
  Dialog,
  Slider,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import type { EditList, ProEditorPluginId } from '../../../api/studio-types';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { AUDIO_FX_PLUGINS, useAudioFxStore } from '../../../plugins/audio-fx';
import {
  addPluginToChain,
  removePluginFromChain,
  reorderPluginChain,
} from '../../../plugins/audio-fx/chain';
import { PluginControls } from './PluginControls';
import { PluginIcon } from './pluginUi';

type Props = {
  editList: EditList;
  onChange: (next: EditList) => void;
};

/** Normalization, master gain and the drag-to-reorder audio add-on chain. */
export function MasteringPanel({ editList, onChange }: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const [collapsed, setCollapsed] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<ProEditorPluginId | null>(
    null,
  );
  const dragPluginRef = useRef<ProEditorPluginId | null>(null);
  const enabledPluginIds = useAudioFxStore((state) => state.enabledPluginIds);

  const pluginChain = editList.pluginChain ?? [];
  const visiblePluginChain = pluginChain.filter((id) =>
    enabledPluginIds.includes(id),
  );
  const addablePluginIds = enabledPluginIds.filter(
    (id) => !pluginChain.includes(id),
  );

  const addPlugin = (id: ProEditorPluginId) => {
    if (!addablePluginIds.includes(id)) {
      return;
    }
    onChange(addPluginToChain(editList, id));
    setPickerOpen(false);
  };

  const togglePluginEnabled = (id: ProEditorPluginId) => {
    const enabled = !AUDIO_FX_PLUGINS[id].isEnabled(editList);
    if (id === 'eq' || id === 'comp' || id === 'limiter' || id === 'filter') {
      onChange({ ...editList, [id]: { ...editList[id], enabled } });
    }
  };

  const moveBy = (id: ProEditorPluginId, offset: -1 | 1) => {
    const index = visiblePluginChain.indexOf(id);
    const neighbour = visiblePluginChain[index + offset];
    if (neighbour) {
      onChange(reorderPluginChain(editList, id, neighbour));
    }
  };

  const setLoudnorm = (patch: Partial<EditList['loudnorm']>) =>
    onChange({ ...editList, loudnorm: { ...editList.loudnorm, ...patch } });

  const normalize = () => {
    const enabled = !editList.loudnorm.enabled;
    onChange({ ...editList, loudnorm: { ...editList.loudnorm, enabled } });
    toast.info(
      enabled
        ? t('studio:masteringPanelBatch31.normalizingToast', {
            lufs: editList.loudnorm.targetLufs,
          })
        : t('studio:masteringPanelBatch31.normalizationOff'),
    );
  };

  return (
    <>
      <StudioPanel
        title={t('studio:masteringPanelMore.mastering')}
        description={
          collapsed ? undefined : t('studio:masteringPanelBatch31.description')
        }
        action={
          <Tooltip
            content={
              collapsed
                ? t('studio:masteringPanelStates.expandMastering')
                : t('studio:masteringPanelStates.minimizeMastering')
            }
            side="top"
          >
            <Button
              size="icon-sm"
              variant="text"
              aria-label={
                collapsed
                  ? t('studio:masteringPanelStates.expandMastering')
                  : t('studio:masteringPanelStates.minimizeMastering')
              }
              onClick={() => setCollapsed((v) => !v)}
            >
              {collapsed ? (
                <ChevronRightIcon size={16} aria-hidden />
              ) : (
                <ChevronDownIcon size={16} aria-hidden />
              )}
            </Button>
          </Tooltip>
        }
      >
        {!collapsed && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={editList.loudnorm.enabled ? 'default' : 'secondary'}
                onClick={normalize}
              >
                <Wand2Icon size={14} aria-hidden className="mr-1.5" />
                {editList.loudnorm.enabled
                  ? t('studio:masteringPanelBatch31.normalizing', {
                      lufs: editList.loudnorm.targetLufs,
                    })
                  : t('studio:masteringPanelBatch31.normalize')}
              </Button>
            </div>

            {editList.loudnorm.enabled && (
              <div className="grid max-w-xl gap-2 sm:grid-cols-2">
                <Slider
                  label={t('studio:masteringPanelMore.targetLoudness')}
                  value={editList.loudnorm.targetLufs}
                  min={-30}
                  max={-5}
                  step={0.5}
                  unit="LUFS"
                  showFooter={false}
                  onValueChange={(targetLufs) => setLoudnorm({ targetLufs })}
                />
                <Slider
                  label={t('studio:masteringPanelMore.truePeak')}
                  value={editList.loudnorm.targetTp}
                  min={-6}
                  max={0}
                  step={0.1}
                  unit="dBTP"
                  showFooter={false}
                  onValueChange={(targetTp) => setLoudnorm({ targetTp })}
                />
              </div>
            )}

            <Slider
              label={t('studio:masteringPanelMore.masterGain')}
              value={editList.gainDb}
              min={-24}
              max={12}
              step={0.5}
              unit="dB"
              showFooter={false}
              className="max-w-xs"
              onValueChange={(gainDb) => onChange({ ...editList, gainDb })}
            />

            <div className="flex flex-row items-start gap-3 overflow-x-auto pb-2">
              {visiblePluginChain.length === 0 ? (
                <PageEmpty
                  title={t('studio:empties.noAudioAddonsInChain')}
                  action={
                    addablePluginIds.length > 0 ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setPickerOpen(true)}
                      >
                        <PlusIcon size={16} aria-hidden />
                        {t('studio:emptyActions.addAudioAddon')}
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                visiblePluginChain.map((id) => {
                  const meta = AUDIO_FX_PLUGINS[id];
                  return (
                    <div
                      key={id}
                      draggable
                      onDragStart={() => {
                        dragPluginRef.current = id;
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const dragId = dragPluginRef.current;
                        dragPluginRef.current = null;
                        if (dragId && dragId !== id) {
                          onChange(reorderPluginChain(editList, dragId, id));
                        }
                      }}
                      onDragEnd={() => {
                        dragPluginRef.current = null;
                      }}
                      className="border-border bg-background-secondary/40 w-80 shrink-0 rounded-lg border p-3"
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <span className="cursor-grab touch-none" aria-hidden>
                          <GripVerticalIcon
                            size={16}
                            className="text-foreground-secondary"
                          />
                        </span>
                        <div className="size-7 shrink-0 overflow-hidden rounded">
                          <PluginIcon id={id} size={16} />
                        </div>
                        <span className="text-sm font-semibold">
                          {meta.label}
                        </span>
                        <span className="text-foreground-secondary flex-1 truncate text-xs">
                          {meta.description}
                        </span>
                        <Tooltip
                          content={t('studio:masteringPanelMore.moveEarlier')}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="text"
                            aria-label={t(
                              'studio:masteringPanelLabels.moveLabelEarlierInThe',
                              { label: meta.label },
                            )}
                            disabled={visiblePluginChain.indexOf(id) === 0}
                            onClick={() => moveBy(id, -1)}
                          >
                            <ChevronLeftIcon size={14} aria-hidden />
                          </Button>
                        </Tooltip>
                        <Tooltip
                          content={t('studio:masteringPanelMore.moveLater')}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="text"
                            aria-label={t(
                              'studio:masteringPanelLabels.moveLabelLaterInThe',
                              { label: meta.label },
                            )}
                            disabled={
                              visiblePluginChain.indexOf(id) ===
                              visiblePluginChain.length - 1
                            }
                            onClick={() => moveBy(id, 1)}
                          >
                            <ChevronRightIcon size={14} aria-hidden />
                          </Button>
                        </Tooltip>
                        <Toggle
                          checked={meta.isEnabled(editList)}
                          onChange={() => togglePluginEnabled(id)}
                          aria-label={
                            meta.isEnabled(editList)
                              ? t('studio:masteringPanelStates.disableItem', {
                                  name: meta.label,
                                })
                              : t('studio:masteringPanelStates.enableItem', {
                                  name: meta.label,
                                })
                          }
                        />
                        <Tooltip
                          content={t(
                            'studio:masteringPanelLabels.removeLabel',
                            {
                              label: meta.label,
                            },
                          )}
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="text"
                            aria-label={t(
                              'studio:masteringPanelLabels.removeLabel',
                              {
                                label: meta.label,
                              },
                            )}
                            onClick={() => setRemoveTarget(id)}
                          >
                            <XIcon size={14} aria-hidden />
                          </Button>
                        </Tooltip>
                      </div>
                      <PluginControls
                        id={id}
                        editList={editList}
                        onChange={onChange}
                      />
                    </div>
                  );
                })
              )}

              {visiblePluginChain.length > 0 && addablePluginIds.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPickerOpen(true)}
                  className="shrink-0 self-start"
                >
                  <PlusIcon size={14} aria-hidden className="mr-1.5" />
                  {t('studio:emptyActions.addAudioAddon')}
                </Button>
              )}
            </div>
          </div>
        )}
      </StudioPanel>

      <ConfirmDialog
        destructive
        isOpen={removeTarget !== null}
        title={
          removeTarget
            ? t('studio:masteringPanel.removeTitleNamed', {
                name: AUDIO_FX_PLUGINS[removeTarget].label,
              })
            : t('studio:masteringPanel.removeTitle')
        }
        description={t('studio:masteringPanel.removeDescription')}
        confirmLabel={t('actions.remove')}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) {
            onChange(removePluginFromChain(editList, removeTarget));
          }
          setRemoveTarget(null);
        }}
      />

      <Dialog.Root isOpen={pickerOpen} onClose={() => setPickerOpen(false)}>
        <Dialog.Title>
          {t('studio:masteringPanelMore.addAnAudioAddOn')}
        </Dialog.Title>
        <CardGrid className="grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
          {addablePluginIds.map((id) => (
            <Card
              key={id}
              title={AUDIO_FX_PLUGINS[id].label}
              subtitle={AUDIO_FX_PLUGINS[id].description}
              image={<PluginIcon id={id} />}
              onClick={() => addPlugin(id)}
            />
          ))}
        </CardGrid>
      </Dialog.Root>
    </>
  );
}
