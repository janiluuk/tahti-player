import { Link, useBlocker } from '@tanstack/react-router';
import { UploadIcon } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { toast } from 'sonner';

import { preferInternalEngine } from '@tahti-player/audio-core';
import { MultitrackEditor } from '@tahti-player/audio-editor';
import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  Input,
  SaveButton,
  SegmentedControl,
  ViewShell,
} from '@tahti-player/ui';
import { VisualizerHost } from '@tahti-player/visualizer';

import {
  fetchSoundVersions,
  uploadSoundVersion,
} from '../../api/sound-versions';
import {
  fetchEditorDraft,
  fetchEditorSource,
  renderEditorDraft,
  saveEditorDraft,
} from '../../api/studio';
import type { EditList } from '../../api/studio-types';
import { createDefaultEditList } from '../../api/studio-types';
import { ClientCapabilityNotice } from '../../components/ClientCapabilityNotice';
import { PageBackLink } from '../../components/PageBackLink';
import { PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { usePolling } from '../../hooks/usePolling';
import { useAudioFxStore } from '../../plugins/audio-fx';
import { chainForRender, withLegacyChain } from '../../plugins/audio-fx/chain';
import { useMasteringFeatureStore } from '../../plugins/mastering/store';
import {
  COALESCE_MS,
  emptyHistory,
  recordEdit,
  redoEdit,
  undoEdit,
  type EditHistory,
} from './pro-editor/editHistory';
import { MasteringPanel } from './pro-editor/MasteringPanel';
import { PromptScoreBridgePanel } from './pro-editor/prompt-bridge/PromptScoreBridgePanel';
import { StemsPanel } from './pro-editor/StemsPanel';
import { TakeMetamorphPanel } from './pro-editor/TakeMetamorphPanel';
import type { EditorPeaks } from './pro-editor/waveform/useWaveformData';
import { WaveformEditor } from './pro-editor/WaveformEditor';
import { useMultitrackSession } from './useMultitrackSession';

/** Keyed by sound so navigating between tracks starts from a clean editor
 * (selection, markers, zoom, unsaved edits, audio) instead of carrying the
 * previous track's state over. */
export function StudioProEditorView({ soundId }: { soundId: string }) {
  return <ProEditor key={soundId} soundId={soundId} />;
}

function ProEditor({ soundId }: { soundId: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const defaultVersionLabel = t(
    'studio:studioProEditorViewLeftovers.editedMix',
  );
  const multitrackBounceLabel = t(
    'studio:studioProEditorViewLeftovers.multitrackBounce',
  );
  const editorModeOptions = useMemo(
    () =>
      [
        {
          id: 'trim' as const,
          label: t('studio:studioProEditorViewLeftovers.trimEffects'),
        },
        {
          id: 'multitrack' as const,
          label: t('studio:studioProEditorViewLeftovers.multitrackViz'),
        },
      ] as const,
    [t],
  );
  const masteringEnabled = useMasteringFeatureStore((state) => state.enabled);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [editorMode, setEditorMode] = useState<'trim' | 'multitrack'>('trim');
  const [editList, setEditList] = useState<EditList | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [serverPeaks, setServerPeaks] = useState<EditorPeaks | null>(null);
  const [history, setHistory] = useState<EditHistory<EditList>>(emptyHistory);
  const lastEditRef = useRef<{ key: string; at: number } | null>(null);
  const [versionLabel, setVersionLabel] = useState(defaultVersionLabel);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const {
    multitrackReady,
    editorProjectId,
    sessionSync,
    persistSession,
    ensureMultitrackSession,
    sendStemsToMultitrack,
  } = useMultitrackSession({
    soundId,
    title,
    editorMode,
    setEditorMode,
    setBusy,
  });
  // A render's versionId while it is PENDING/PROCESSING, polled for
  // completion — the old Next app streamed live SSE progress; the SPA has no
  // equivalent, so without this a render is fire-and-forget.
  const [renderPendingVersionId, setRenderPendingVersionId] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [renderPromptOpen, setRenderPromptOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  // Bumped on every edit so a save only clears `dirty` if nothing changed
  // while it was in flight.
  const editRevisionRef = useRef(0);

  const markEdited = () => {
    editRevisionRef.current += 1;
    setDirty(true);
  };

  const edit = (next: EditList, coalesceKey?: string) => {
    if (!editList) {
      return;
    }
    const now = Date.now();
    const last = lastEditRef.current;
    const coalesce = Boolean(
      coalesceKey && last?.key === coalesceKey && now - last.at < COALESCE_MS,
    );
    lastEditRef.current = coalesceKey ? { key: coalesceKey, at: now } : null;
    setHistory((current) => recordEdit(current, editList, coalesce));
    setEditList(next);
    markEdited();
  };

  const undo = () => {
    const step = editList && undoEdit(history, editList);
    if (step) {
      lastEditRef.current = null;
      setHistory(step.history);
      setEditList(step.value);
      markEdited();
    }
  };

  const redo = () => {
    const step = editList && redoEdit(history, editList);
    if (step) {
      lastEditRef.current = null;
      setHistory(step.history);
      setEditList(step.value);
      markEdited();
    }
  };

  const onEditorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      !(event.ctrlKey || event.metaKey) ||
      target.closest('input, textarea, select, [contenteditable="true"]')
    ) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault();
      undo();
    } else if ((key === 'z' && event.shiftKey) || key === 'y') {
      event.preventDefault();
      redo();
    }
  };

  const leaveGuard = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: dirty,
    withResolver: true,
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    Promise.all([fetchEditorSource(soundId), fetchEditorDraft(soundId)])
      .then(([src, draft]) => {
        if (cancelled) {
          return;
        }
        setSourceUrl(src.data.url);
        setTitle(src.data.title);
        const fromDraft = draft.data.editList;
        const durationHint =
          src.data.durationSec ?? fromDraft?.sourceDuration ?? 180;
        const list = withLegacyChain(
          fromDraft ?? createDefaultEditList(durationHint),
        );
        setEditList(
          src.data.durationSec && list.sourceDuration < 1
            ? { ...list, sourceDuration: src.data.durationSec }
            : list,
        );
        setUpdatedAt(draft.data.updatedAt);
        setServerPeaks(draft.data.editorPeaks ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [soundId, loadAttempt]);

  usePolling(
    () => {
      fetchSoundVersions(soundId)
        .then((r) => {
          const version = r.data.find((v) => v.id === renderPendingVersionId);
          if (
            !version ||
            version.status === 'PENDING' ||
            version.status === 'PROCESSING'
          ) {
            return;
          }
          setRenderPendingVersionId(null);
          const text =
            version.status === 'READY'
              ? version.isActive
                ? t('studio:studioProEditorViewBatch30.versionReadyLive', {
                    number: version.versionNumber,
                  })
                : t('studio:studioProEditorViewBatch30.versionReadyInactive', {
                    number: version.versionNumber,
                  })
              : t('studio:studioProEditorViewBatch30.versionFailed', {
                  number: version.versionNumber,
                });
          setMessage(text);
          if (version.status === 'READY') {
            toast.success(text);
          } else {
            toast.error(text);
          }
        })
        .catch(() => undefined);
    },
    4000,
    Boolean(renderPendingVersionId),
  );

  const adoptDecodedDuration = (seconds: number) =>
    setEditList((prev) =>
      prev && prev.sourceDuration < 1
        ? { ...prev, sourceDuration: seconds }
        : prev,
    );

  const save = async () => {
    if (!editList) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const revisionAtSave = editRevisionRef.current;
    try {
      const result = await saveEditorDraft(soundId, editList, updatedAt);
      if (!result.ok) {
        setMessage(result.error);
        toast.error(result.error);
        return;
      }
      setUpdatedAt(result.updatedAt);
      if (editRevisionRef.current === revisionAtSave) {
        setDirty(false);
      }
      setMessage(t('studio:toasts.draftSaved'));
      toast.success(i18n.t('studio:toasts.draftSaved'));
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotSaveDraft'));
    } finally {
      setBusy(false);
    }
  };

  const render = async (activate: boolean) => {
    if (!editList) {
      return;
    }
    setRenderPromptOpen(false);
    setBusy(true);
    setMessage(null);
    const revisionAtSave = editRevisionRef.current;
    try {
      const saveFirst = await saveEditorDraft(soundId, editList, updatedAt);
      if (saveFirst.ok) {
        setUpdatedAt(saveFirst.updatedAt);
        if (editRevisionRef.current === revisionAtSave) {
          setDirty(false);
        }
      } else {
        // The render still uses the edits on screen; just say the draft
        // itself was not stored.
        toast.warning(
          i18n.t('studio:toasts.draftNotSavedReason', {
            error: saveFirst.error,
          }),
        );
      }
      const result = await renderEditorDraft(
        soundId,
        chainForRender(editList, useAudioFxStore.getState().enabledPluginIds),
        versionLabel.trim() || defaultVersionLabel,
        activate,
      );
      if (!result.ok) {
        setMessage(result.error);
        toast.error(result.error);
        return;
      }
      let text: string;
      if (result.status === 'PENDING' || result.status === 'PROCESSING') {
        setRenderPendingVersionId(result.versionId);
        text = activate
          ? t('studio:studioProEditorViewBatch30.renderingLive')
          : t('studio:studioProEditorViewBatch30.renderingNewRevision');
      } else {
        text = activate
          ? t('studio:studioProEditorViewBatch30.renderStartedLive', {
              versionId: result.versionId,
              status: result.status.toLowerCase(),
            })
          : t('studio:studioProEditorViewBatch30.savedAsNewRevision', {
              versionId: result.versionId,
              status: result.status.toLowerCase(),
            });
      }
      setMessage(text);
      toast.success(text);
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotStartRender'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudioGate requireChannel={false}>
      <div
        className="studio-page-layout mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-1 py-2"
        onKeyDown={onEditorKeyDown}
      >
        <div className="flex flex-wrap gap-3 text-xs">
          <PageBackLink to="/studio/sounds" label={t('studio.tracks')} />
          <Link
            to="/studio/sounds/$id"
            params={{ id: soundId }}
            search={{ edit: true }}
            className="text-foreground-secondary hover:underline"
          >
            {t('studio:proEditor.metadata')}
          </Link>
          <Link
            to="/studio/editor"
            className="text-foreground-secondary hover:underline"
          >
            {t('studio:proEditor.projects')}
          </Link>
          {masteringEnabled && (
            <Link
              to="/studio/mastering/$id"
              params={{ id: soundId }}
              className="text-foreground-secondary hover:underline"
            >
              {t('studio:proEditor.mastering')}
            </Link>
          )}
        </div>

        <ViewShell
          title={title || t('studio:studioProEditorViewBatch30.proEditor')}
          classes={{ root: 'px-0 pt-0' }}
        >
          <ClientCapabilityNotice
            kind="partial"
            title={t('studio:proEditor.studioEditor')}
          >
            {t('studio:studioProEditorViewBatch30.capabilityNotice')}
          </ClientCapabilityNotice>

          <SegmentedControl
            aria-label={t('studio:proEditor.editorMode')}
            className="w-fit"
            options={editorModeOptions}
            value={editorMode}
            onChange={(mode) => {
              if (mode === editorMode) {
                return;
              }
              setEditorMode(mode);
              if (mode !== 'multitrack') {
                return;
              }
              if (!multitrackReady) {
                void ensureMultitrackSession();
              } else {
                preferInternalEngine();
              }
            }}
          />

          {loading ? (
            <StudioPanel>
              <PageLoading label={t('studio:loading.loadingEditor')} />
            </StudioPanel>
          ) : loadFailed || !editList ? (
            <PageError
              title={t('studio:loadErrors.couldNotLoadTheEditor')}
              description={t('studio:loadErrors.checkYourConnection')}
              onRetry={() => setLoadAttempt((n) => n + 1)}
            />
          ) : (
            <>
              {editorMode === 'trim' ? (
                <WaveformEditor
                  sourceUrl={sourceUrl}
                  serverPeaks={serverPeaks}
                  editList={editList}
                  onChange={edit}
                  onDuration={adoptDecodedDuration}
                  canUndo={history.past.length > 0}
                  canRedo={history.future.length > 0}
                  onUndo={undo}
                  onRedo={redo}
                />
              ) : (
                <MultitrackEditor
                  showVizSlot
                  vizSlot={
                    <VisualizerHost className="h-full min-h-48 w-full" />
                  }
                  onBounce={async (blob) => {
                    setBusy(true);
                    try {
                      const file = new File(
                        [blob],
                        `${title || 'mixdown'}-bounce.wav`,
                        { type: blob.type || 'audio/wav' },
                      );
                      const uploaded = await uploadSoundVersion(
                        soundId,
                        file,
                        versionLabel.trim() || multitrackBounceLabel,
                      );
                      if (uploaded.ok) {
                        toast.success(
                          t(
                            'studio:studioProEditorViewBatch30.bounceUploaded',
                            {
                              number: uploaded.versionNumber,
                            },
                          ),
                        );
                        setMessage(
                          t(
                            'studio:studioProEditorViewBatch30.bounceUploadedStatus',
                            {
                              number: uploaded.versionNumber,
                              status: uploaded.status,
                            },
                          ),
                        );
                      } else {
                        toast.error(uploaded.error);
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = file.name;
                        a.click();
                        URL.revokeObjectURL(url);
                        toast.info(
                          i18n.t('studio:toasts.wavDownloadedFallback'),
                        );
                      }
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              )}

              {editorMode === 'trim' ? (
                <>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <StemsPanel
                      soundId={soundId}
                      onSendToMultitrack={(job) =>
                        void sendStemsToMultitrack(job)
                      }
                    />

                    <StudioPanel title={t('studio:proEditor.export')}>
                      <form
                        className="flex flex-col gap-3"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void save();
                        }}
                      >
                        <Input
                          label={t('studio:proEditor.versionLabel')}
                          value={versionLabel}
                          onChange={(e) => setVersionLabel(e.target.value)}
                        />
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => setRenderPromptOpen(true)}
                          >
                            <UploadIcon
                              size={16}
                              aria-hidden
                              className="mr-1.5"
                            />
                            {t('studio:proEditor.renderVersion')}
                          </Button>
                          <SaveButton
                            saving={busy}
                            label={t('studio:proEditor.saveDraft')}
                            type="submit"
                          />
                        </div>
                        {message && (
                          <p
                            className="text-foreground-secondary text-sm"
                            role="status"
                          >
                            {message}
                          </p>
                        )}
                      </form>
                    </StudioPanel>
                  </div>

                  <MasteringPanel
                    editList={editList}
                    onChange={(next) => edit(next, 'mastering')}
                  />
                </>
              ) : (
                <>
                  <StemsPanel
                    soundId={soundId}
                    onSendToMultitrack={(job) =>
                      void sendStemsToMultitrack(job)
                    }
                  />
                  <TakeMetamorphPanel
                    soundId={soundId}
                    onAdded={setVersionLabel}
                  />
                  <StudioPanel title={t('studio:proEditor.multitrackSession')}>
                    <div className="flex flex-col gap-3">
                      <p
                        className="text-foreground-secondary text-sm"
                        role="status"
                      >
                        {sessionSync === 'synced'
                          ? t('studio:studioProEditorViewBatch30.sessionSynced')
                          : sessionSync === 'syncing'
                            ? t(
                                'studio:studioProEditorViewBatch30.syncingSession',
                              )
                            : sessionSync === 'local'
                              ? t(
                                  'studio:studioProEditorViewStates.localOnlyServerSyncUnavailable',
                                )
                              : t(
                                  'studio:studioProEditorViewStates.openMultitrackToLinkAn',
                                )}
                      </p>
                      <Input
                        label={t('studio:proEditor.versionLabel')}
                        value={versionLabel}
                        onChange={(e) => setVersionLabel(e.target.value)}
                      />
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy || !editorProjectId}
                          onClick={() => void persistSession()}
                        >
                          {t('studio:proEditor.saveSession')}
                        </Button>
                      </div>
                      <p className="text-foreground-secondary text-sm">
                        <strong>{t('studio:proEditor.bounce')}</strong>{' '}
                        {t('studio:studioProEditorViewBatch30.bounceHelp')}
                      </p>
                      {message && (
                        <p
                          className="text-foreground-secondary text-sm"
                          role="status"
                        >
                          {message}
                        </p>
                      )}
                    </div>
                  </StudioPanel>
                </>
              )}

              <PromptScoreBridgePanel />
            </>
          )}
        </ViewShell>

        <Dialog.Root
          isOpen={renderPromptOpen}
          onClose={() => setRenderPromptOpen(false)}
        >
          <Dialog.Title>
            {t('studio:studioProEditorViewBatch30.renderTitle', {
              label: versionLabel.trim() || defaultVersionLabel,
            })}
          </Dialog.Title>
          <Dialog.Description>
            {t('studio:proEditor.overwriteReplacesWhatAposS')}
          </Dialog.Description>
          <Dialog.Actions>
            <Dialog.Close>{t('studio:proEditor.cancel')}</Dialog.Close>
            <Button variant="secondary" onClick={() => void render(false)}>
              {t('studio:proEditor.saveAsNewRevision')}
            </Button>
            <Button intent="danger" onClick={() => void render(true)}>
              {t('studio:proEditor.overwriteLiveVersion')}
            </Button>
          </Dialog.Actions>
        </Dialog.Root>

        <Dialog.Root
          isOpen={leaveGuard.status === 'blocked'}
          onClose={() => leaveGuard.reset?.()}
        >
          <Dialog.Title>
            {t('studio:proEditor.leaveWithoutSaving')}
          </Dialog.Title>
          <Dialog.Description>
            {t('studio:proEditor.yourEditsToThisTrack')}
          </Dialog.Description>
          <Dialog.Actions>
            <Dialog.Close>{t('studio:proEditor.stay')}</Dialog.Close>
            <Button intent="danger" onClick={() => leaveGuard.proceed?.()}>
              {t('studio:proEditor.leaveWithoutSaving2')}
            </Button>
          </Dialog.Actions>
        </Dialog.Root>
      </div>
    </StudioGate>
  );
}
