import {
  ActivityIcon,
  BanIcon,
  CheckCircle2Icon,
  ImageIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Dialog,
  EditIconButton,
  InlineError,
  Input,
  SaveButton,
  Textarea,
} from '@tahti-player/ui';

import {
  createAdminInternetRadioPreset,
  deleteAdminInternetRadioPreset,
  fetchAdminInternetRadioPresets,
  patchAdminInternetRadioPreset,
  type AdminInternetRadioPreset,
  type AdminInternetRadioPresetInput,
} from '../../api/admin';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageEmpty, PageLoading } from '../../components/PageStates';
import { RadioStationCover } from '../../components/RadioStationCover';
import { StudioPanel } from '../../components/StudioPanel';
import { RADIO_STATIONS, type RadioStation } from '../../content/radioStations';
import {
  persistRadioStationCover,
  toPersistableMediaUrl,
} from '../../lib/radioStationCover';
import { useStationHealthStore } from '../../stores/stationHealthStore';
import {
  CatalogStationsPanel,
  StreamUrlText,
  TahtiRadioStationPanel,
} from './AdminStationSections';
import { StationHealthCell } from './StationHealthCell';

const EMPTY_PRESET_DRAFT: AdminInternetRadioPresetInput = {
  name: '',
  genre: '',
  description: '',
  iconUrl: '',
  programmingUrl: '',
  streamUrl: '',
};

function catalogStationIdForName(name: string): string | undefined {
  return RADIO_STATIONS.find((station) => station.name === name.trim())?.id;
}

function catalogLogoForName(name: string): string | undefined {
  return RADIO_STATIONS.find((station) => station.name === name.trim())
    ?.logoUrl;
}

const HTTPS_PREFIX = 'https://';

function draftFromCatalogStation(
  station: RadioStation,
): AdminInternetRadioPresetInput {
  return {
    name: station.name,
    genre: station.genre,
    description: '',
    iconUrl: station.logoUrl,
    programmingUrl: station.programmingUrl ?? '',
    streamUrl: station.streamUrl ?? '',
  };
}

function draftFromPreset(
  preset: AdminInternetRadioPreset,
): AdminInternetRadioPresetInput {
  return {
    name: preset.name,
    genre: preset.genre ?? '',
    description: preset.description ?? '',
    iconUrl: preset.iconUrl ?? '',
    programmingUrl: preset.programmingUrl ?? '',
    streamUrl: preset.streamUrl ?? '',
  };
}

export function InternetRadioPresetsPanel() {
  const { t } = useTranslation(['web', 'admin']);

  const [presets, setPresets] = useState<AdminInternetRadioPreset[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] =
    useState<AdminInternetRadioPresetInput>(EMPTY_PRESET_DRAFT);
  const [pending, setPending] = useState(false);
  const [pendingRemove, setPendingRemove] =
    useState<AdminInternetRadioPreset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const checkStream = useStationHealthStore((s) => s.check);

  const reload = () => {
    setLoading(true);
    void fetchAdminInternetRadioPresets().then((result) => {
      setPresets(result.data);
      setLoading(false);
    });
  };

  useEffect(reload, []);

  const openNew = (initial = EMPTY_PRESET_DRAFT) => {
    setEditingId(null);
    setDraft(initial);
    setError(null);
    setEditorOpen(true);
  };

  const openEdit = (preset: AdminInternetRadioPreset) => {
    setEditingId(preset.id);
    setDraft(draftFromPreset(preset));
    setError(null);
    setEditorOpen(true);
  };

  const save = () => {
    if (!draft.name.trim()) {
      return;
    }
    const streamUrl = draft.streamUrl?.trim();
    if (streamUrl && !streamUrl.startsWith(HTTPS_PREFIX)) {
      setError('Stream URL must start with https://');
      return;
    }
    setPending(true);
    setError(null);
    const input: AdminInternetRadioPresetInput = {
      name: draft.name.trim(),
      genre: draft.genre?.trim() || undefined,
      description: draft.description?.trim() || undefined,
      iconUrl: draft.iconUrl?.trim()
        ? toPersistableMediaUrl(draft.iconUrl.trim())
        : undefined,
      programmingUrl: draft.programmingUrl?.trim() || undefined,
      streamUrl: draft.streamUrl?.trim() || undefined,
    };
    const request = editingId
      ? patchAdminInternetRadioPreset(editingId, input)
      : createAdminInternetRadioPreset(input);
    void request.then((result) => {
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditorOpen(false);
      reload();
    });
  };

  const toggleEnabled = (preset: AdminInternetRadioPreset) => {
    void patchAdminInternetRadioPreset(preset.id, {
      enabled: !preset.enabled,
    }).then((result) => {
      if (result.ok) {
        reload();
      } else {
        setListError(result.error);
      }
    });
  };

  const testAll = () => {
    for (const preset of presets) {
      if (preset.streamUrl) {
        void checkStream(preset.streamUrl);
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <TahtiRadioStationPanel />
      <StudioPanel
        title={t(
          'admin:internetRadioPresetsPanelLabels.internetRadioListenPageDefaults',
          { length: presets.length },
        )}
        description={t('admin:radioPresetsAdmin.stationsToggledOnHereAppear')}
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              className="gap-1.5"
              size="sm"
              variant="secondary"
              disabled={presets.length === 0}
              onClick={testAll}
            >
              <ActivityIcon size={15} aria-hidden />
              {t('admin:radioPresetsAdmin.testAll')}
            </Button>
            <Button size="sm" onClick={() => openNew()}>
              <PlusIcon size={15} aria-hidden className="mr-1.5" />
              {t('admin:adminPresets.addStation')}
            </Button>
          </div>
        }
      >
        {listError ? (
          <InlineError className="mb-3">{listError}</InlineError>
        ) : null}
        {loading ? (
          <PageLoading label={t('admin:loading.loadingStations')} />
        ) : presets.length === 0 ? (
          <PageEmpty
            title={t('admin:empties.noInternetRadioStationsYet')}
            description={t('admin:empties.addOneToOfferItAs')}
            action={
              <Button size="sm" variant="secondary" onClick={() => openNew()}>
                <PlusIcon size={16} aria-hidden />
                {t('admin:adminPresets.addStation')}
              </Button>
            }
          />
        ) : (
          <ul className="divide-border divide-y">
            {presets.map((preset) => (
              <li
                key={preset.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="bg-background-secondary flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg text-xs font-bold">
                  <RadioStationCover
                    src={preset.iconUrl ?? ''}
                    label={preset.name}
                    stationName={preset.name}
                    catalogStationId={catalogStationIdForName(preset.name)}
                    presetId={preset.id}
                    onCoverChange={(iconUrl) =>
                      setPresets((current) =>
                        current.map((item) =>
                          item.id === preset.id ? { ...item, iconUrl } : item,
                        ),
                      )
                    }
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{preset.name}</span>
                    <Badge
                      variant="pill"
                      color={preset.enabled ? 'green' : undefined}
                    >
                      {preset.enabled
                        ? t(
                            'admin:internetRadioPresetsPanelStates.enabledForEveryone',
                          )
                        : t('admin:internetRadioPresetsPanelStates.off')}
                    </Badge>
                  </div>
                  <div className="text-foreground-secondary truncate text-xs">
                    {preset.genre ?? i18n.t('admin:batch57.noGenre')}
                  </div>
                  <StreamUrlText url={preset.streamUrl} />
                  <StationHealthCell
                    streamUrl={preset.streamUrl}
                    name={preset.name}
                  />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    className="gap-1.5"
                    size="sm"
                    variant={preset.enabled ? 'secondary' : 'default'}
                    onClick={() => toggleEnabled(preset)}
                  >
                    {preset.enabled ? (
                      <BanIcon size={14} aria-hidden />
                    ) : (
                      <CheckCircle2Icon size={14} aria-hidden />
                    )}
                    {preset.enabled
                      ? t('admin:internetRadioPresetsPanelStates.disable')
                      : t(
                          'admin:internetRadioPresetsPanelStates.enableForEveryone',
                        )}
                  </Button>
                  <EditIconButton
                    label={t('admin:internetRadioPresetsPanelLabels.editName', {
                      name: preset.name,
                    })}
                    variant="text"
                    onClick={() => openEdit(preset)}
                  />
                  <Button
                    className="gap-1.5"
                    size="sm"
                    variant="text"
                    onClick={() => setPendingRemove(preset)}
                  >
                    <Trash2Icon
                      className="text-accent-red-strong"
                      size={14}
                      aria-hidden
                    />
                    {t('admin:radioPresetsAdmin.remove')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Dialog.Root
          isOpen={editorOpen}
          onClose={() => {
            if (!pending) {
              setEditorOpen(false);
            }
          }}
          className="max-w-lg"
        >
          <Dialog.Title>
            {editingId
              ? t('admin:internetRadioPresetsPanelStates.editStation')
              : t(
                  'admin:internetRadioPresetsPanelStates.addInternetRadioStation',
                )}
          </Dialog.Title>
          <Dialog.Description>
            {t('admin:radioPresetsAdmin.shownAsADefaultIn')}
          </Dialog.Description>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-center gap-2 self-center">
                <RadioStationCover
                  src={draft.iconUrl || ''}
                  label={draft.name.trim() || 'Station'}
                  stationName={draft.name.trim() || 'Station'}
                  catalogStationId={catalogStationIdForName(draft.name)}
                  presetId={editingId ?? undefined}
                  persist={Boolean(editingId)}
                  className="h-28 w-28 overflow-hidden rounded-lg"
                  onCoverChange={(iconUrl) => {
                    setDraft((current) => ({ ...current, iconUrl }));
                    if (editingId) {
                      setPresets((current) =>
                        current.map((item) =>
                          item.id === editingId ? { ...item, iconUrl } : item,
                        ),
                      );
                    }
                  }}
                />
                <span className="text-foreground-secondary text-xs">
                  {t('admin:radioPresetsAdmin.stationLogoJpegPngOr')}
                </span>
                {catalogLogoForName(draft.name) ? (
                  <Button
                    className="gap-1.5"
                    type="button"
                    size="xs"
                    variant="text"
                    disabled={
                      pending ||
                      draft.iconUrl === catalogLogoForName(draft.name)
                    }
                    onClick={() => {
                      const logoUrl = catalogLogoForName(draft.name);
                      if (!logoUrl) {
                        return;
                      }
                      setDraft((current) => ({ ...current, iconUrl: logoUrl }));
                      if (!editingId) {
                        return;
                      }
                      void persistRadioStationCover({
                        catalogStationId: catalogStationIdForName(draft.name),
                        presetId: editingId,
                        stationName: draft.name.trim() || 'Station',
                        logoUrl,
                      }).then((result) => {
                        if (!result.ok) {
                          setError(result.error);
                          return;
                        }
                        setPresets((current) =>
                          current.map((item) =>
                            item.id === editingId
                              ? { ...item, iconUrl: logoUrl }
                              : item,
                          ),
                        );
                      });
                    }}
                  >
                    <ImageIcon size={14} aria-hidden />
                    {t('admin:radioPresetsAdmin.useCatalogLogo')}
                  </Button>
                ) : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  autoComplete="off"
                  label={t('admin:radioPresetsAdmin.name')}
                  value={draft.name}
                  placeholder="Radio Helsinki"
                  onChange={(event) =>
                    setDraft({ ...draft, name: event.target.value })
                  }
                />
                <Input
                  label={t('admin:radioPresetsAdmin.genre')}
                  value={draft.genre ?? ''}
                  placeholder={t('admin:radioPresetsAdmin.world')}
                  onChange={(event) =>
                    setDraft({ ...draft, genre: event.target.value })
                  }
                />
              </div>
              <Textarea
                submitOnModEnter
                label={t('admin:radioPresetsAdmin.description')}
                value={draft.description ?? ''}
                rows={2}
                placeholder={t(
                  'admin:radioPresetsAdmin.whatListenersShouldExpectFrom',
                )}
                onChange={(event) =>
                  setDraft({ ...draft, description: event.target.value })
                }
              />
              <Input
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('admin:radioPresetsAdmin.streamUrl')}
                value={draft.streamUrl ?? ''}
                placeholder="https://stream.example.com/live.mp3"
                description={t(
                  'admin:radioPresetsAdmin.directPlayableHttpsStreamUrl',
                )}
                onChange={(event) =>
                  setDraft({ ...draft, streamUrl: event.target.value })
                }
              />
              <StationHealthCell
                streamUrl={draft.streamUrl?.trim() || null}
                name={draft.name.trim() || 'this'}
              />
              <Input
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('admin:radioPresetsAdmin.programmingUrlOptional')}
                value={draft.programmingUrl ?? ''}
                placeholder="https://example.com/now-playing"
                description="“What's on now” endpoint, if the station exposes one — display-only."
                onChange={(event) =>
                  setDraft({ ...draft, programmingUrl: event.target.value })
                }
              />
              {error ? <InlineError>{error}</InlineError> : null}
            </div>
            <Dialog.Actions>
              <Dialog.Close>{t('admin:radioPresetsAdmin.cancel')}</Dialog.Close>
              {editingId ? (
                <SaveButton
                  disabled={pending || !draft.name.trim()}
                  saving={pending}
                  label={t('admin:radioPresetsAdmin.saveChanges')}
                  type="submit"
                />
              ) : (
                <Button
                  className="gap-1.5"
                  disabled={pending || !draft.name.trim()}
                  type="submit"
                >
                  <PlusIcon size={14} aria-hidden />
                  {t('admin:radioPresetsAdmin.addStation')}
                </Button>
              )}
            </Dialog.Actions>
          </form>
        </Dialog.Root>
        <ConfirmDialog
          isOpen={pendingRemove !== null}
          title={
            pendingRemove
              ? t('admin:adminRadioPresets.removeTitleNamed', {
                  name: pendingRemove.name,
                })
              : t('admin:adminRadioPresets.removeTitle')
          }
          description={t('admin:adminRadioPresets.removeDescription')}
          confirmLabel={t('actions.remove')}
          destructive
          onCancel={() => setPendingRemove(null)}
          onConfirm={() => {
            const preset = pendingRemove;
            if (!preset) {
              return;
            }
            setPendingRemove(null);
            void deleteAdminInternetRadioPreset(preset.id).then((result) => {
              if (!result.ok) {
                setError(result.error);
                return;
              }
              reload();
            });
          }}
        />
      </StudioPanel>
      <CatalogStationsPanel
        presetNames={new Set(presets.map((preset) => preset.name))}
        onAdd={(station) => openNew(draftFromCatalogStation(station))}
      />
    </div>
  );
}
