import {
  AudioLinesIcon,
  MicIcon,
  PlayIcon,
  Trash2Icon,
  UploadIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  EditIconButton,
  FilePicker,
  InlineError,
  SectionTitle,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  deleteAnnouncementClip,
  fetchAnnouncementClips,
  fetchAnnouncementPreview,
  patchAnnouncementClip,
  setProfileBackgroundClip,
  uploadAnnouncementClip,
  type AnnouncementClip,
} from '../api/announcements';
import { fetchProgramme, type ProgrammeItem } from '../api/studio-extras';
import { usePolling } from '../hooks/usePolling';
import { toastWithUndo } from '../lib/undoToast';
import { ClipEditorDialog } from './channel-clips/ClipEditorDialog';
import { VoiceRecorder } from './channel-clips/VoiceRecorder';
import { PageEmpty, PageError, PageLoading } from './PageStates';

export function ChannelAnnouncementsPanel() {
  const { t } = useTranslation('web');
  const [clips, setClips] = useState<AnnouncementClip[]>([]);
  const [programs, setPrograms] = useState<ProgrammeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actionModal, setActionModal] = useState<'upload' | 'record' | null>(
    null,
  );
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [editor, setEditor] = useState<AnnouncementClip | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AnnouncementClip | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clipsOn, setClipsOn] = useState<boolean | null>(null);
  const previewRequest = useRef(0);
  const mounted = useRef(true);

  const reload = useCallback(() => {
    void fetchAnnouncementClips().then((result) => {
      if (!mounted.current) {
        return;
      }
      const reason =
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null;
      setLoadError(reason);
      if (!reason) {
        setClips(result.data);
      }
      setLoading(false);
    });
  }, []);
  useEffect(() => {
    void fetchProgramme().then((result) => {
      if (mounted.current && !result.meta.reason) {
        setClipsOn(result.data.announcementsEnabled);
      }
    });
  }, []);
  useEffect(() => {
    mounted.current = true;
    reload();
    return () => {
      mounted.current = false;
      previewRequest.current++;
    };
  }, [reload]);
  usePolling(
    reload,
    5000,
    clips.some(
      (c) => c.renderStatus === 'PROCESSING' || c.draftStatus === 'PROCESSING',
    ),
  );

  const openEditor = async (clip: AnnouncementClip) => {
    previewRequest.current++;
    setPreviewId(null);
    setPreviewUrl(null);
    const result = await fetchProgramme();
    if (!mounted.current) {
      return;
    }
    setPrograms(
      result.data.items.filter(
        (p) => p.isFallback && p.status === 'READY' && !p.embedProvider,
      ),
    );
    setEditor(clip);
  };
  const upload = async (file: File) => {
    setUploading(true);
    const result = await uploadAnnouncementClip(file);
    if (!mounted.current) {
      return;
    }
    setUploading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const created = result.clip;
    setClips((current) => [created, ...current]);
    setActionModal(null);
    toastWithUndo(i18n.t('web:batch56.clipUploadedInactive'), {
      undo: () => deleteAnnouncementClip(created.id),
      undoneMessage: i18n.t('web:batch56.clipRemoved'),
      onUndone: () =>
        setClips((current) => current.filter((clip) => clip.id !== created.id)),
    });
    await openEditor(result.clip);
  };
  const toggle = async (clip: AnnouncementClip) => {
    setBusyId(clip.id);
    const result = await patchAnnouncementClip(clip.id, {
      isEnabled: !clip.isEnabled,
    });
    setBusyId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setClips((current) =>
      current.map((c) => (c.id === clip.id ? result.clip : c)),
    );
  };
  const preview = async (clip: AnnouncementClip) => {
    const request = ++previewRequest.current;
    setPreviewUrl(null);
    if (previewId === clip.id) {
      setPreviewId(null);
      return;
    }
    setPreviewId(clip.id);
    const result = await fetchAnnouncementPreview(clip.id);
    if (request !== previewRequest.current) {
      return;
    }
    if (!result.ok) {
      setPreviewId(null);
      toast.error(result.error);
      return;
    }
    setPreviewUrl(result.url);
  };
  const pageMusic = async (clip: AnnouncementClip) => {
    setBusyId(clip.id);
    const result = await setProfileBackgroundClip(
      clip.isProfileBackground ? null : clip.id,
    );
    setBusyId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    reload();
  };
  const remove = async () => {
    if (!pendingDelete || busyId) {
      return;
    }
    setBusyId(pendingDelete.id);
    setDeleteError('');
    const result = await deleteAnnouncementClip(pendingDelete.id);
    setBusyId(null);
    if (!result.ok) {
      setDeleteError(result.error);
      return;
    }
    setClips((current) => current.filter((c) => c.id !== pendingDelete.id));
    if (previewId === pendingDelete.id) {
      previewRequest.current++;
      setPreviewId(null);
      setPreviewUrl(null);
    }
    setPendingDelete(null);
  };

  return (
    <section id="channel-clips" className="flex flex-col gap-5">
      <div className="border-primary/30 bg-primary/10 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-lg shadow-sm">
            <AudioLinesIcon size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <SectionTitle
              title={t('channelAnnouncementsPanel.managerTitle')}
              wrap
            />
            <p className="text-foreground-secondary mt-1 max-w-2xl text-sm">
              {t('channelAnnouncementsPanel.managerDescription')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip
            content={t('channelAnnouncementsPanel.uploadAudio')}
            side="top"
          >
            <Button
              size="icon"
              variant="secondary"
              disabled={uploading}
              onClick={() => setActionModal('upload')}
              aria-label={t('channelAnnouncementsPanel.uploadAudio')}
            >
              <UploadIcon size={18} aria-hidden />
            </Button>
          </Tooltip>
          <Tooltip
            content={t('channelAnnouncementsPanel.recordVoice')}
            side="top"
          >
            <Button
              size="icon"
              disabled={uploading}
              onClick={() => setActionModal('record')}
              aria-label={t('channelAnnouncementsPanel.recordVoice')}
            >
              <MicIcon size={18} aria-hidden />
            </Button>
          </Tooltip>
        </div>
      </div>
      {loading ? (
        <PageLoading label={t('loading.loadingAnnouncements')} />
      ) : loadError && clips.length === 0 ? (
        <PageError
          title={t('loadErrors.couldNotLoadYourAnnouncementClips')}
          description={loadError}
          onRetry={reload}
        />
      ) : clips.length === 0 ? (
        <PageEmpty
          title={t('empties.noAnnouncementClipsYet')}
          description={t('empties.giveYourChannelAVoiceRecord')}
          action={
            <Button
              size="sm"
              disabled={uploading}
              onClick={() => setActionModal('record')}
            >
              <MicIcon size={16} aria-hidden />
              {t('emptyActions.recordVoice')}
            </Button>
          }
        />
      ) : (
        <ul className="border-border divide-border bg-background divide-y rounded-xl border">
          {clips.map((clip) => (
            <li key={clip.id} className="flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-40 flex-1">
                <div className="font-semibold">{clip.title}</div>
                <p className="text-foreground-secondary text-xs">
                  {clip.durationSec == null
                    ? t('channelAnnouncementsPanelBatch30.durationPending')
                    : t('channelAnnouncementsPanelBatch30.durationSeconds', {
                        seconds: clip.durationSec,
                      })}{' '}
                  ·{' '}
                  {clip.renderStatus === 'PROCESSING'
                    ? t('channelAnnouncementsPanelStates.processing')
                    : clip.renderStatus === 'ERROR'
                      ? t('channelAnnouncementsPanelStates.renderFailed')
                      : !clip.isEnabled
                        ? t('channelAnnouncementsPanelStates.inactive')
                        : clipsOn === false
                          ? t('channelAnnouncementsPanelStates.pausedClipsOff')
                          : t(
                              'channelAnnouncementsPanelStates.enabledInRotation',
                            )}
                  {clip.draftStatus
                    ? ` · ${t(
                        'channelAnnouncementsPanelBatch30.previewStatus',
                        {
                          status: clip.draftStatus.toLowerCase(),
                        },
                      )}`
                    : ''}
                </p>
                <p className="text-foreground-secondary text-xs">
                  {clip.placement === 'BEFORE'
                    ? t('channelAnnouncementsPanelBatch30.beforeSelected')
                    : clip.placement === 'AFTER'
                      ? t('channelAnnouncementsPanelBatch30.afterSelected')
                      : clip.scheduleMode === 'AFTER_EVERY'
                        ? t('channelAnnouncementsPanelBatch30.afterEvery')
                        : clip.scheduleMode === 'EVERY_NTH'
                          ? t('channelAnnouncementsPanelBatch30.everyNth', {
                              count: clip.everyNth ?? 0,
                            })
                          : t('channelAnnouncementsPanelBatch30.occasionally')}
                </p>
              </div>
              <Toggle
                aria-label={t('channelAnnouncementsPanelLabels.enableTitle', {
                  title: clip.title,
                })}
                checked={clip.isEnabled}
                disabled={busyId !== null || clip.renderStatus !== 'READY'}
                onChange={() => void toggle(clip)}
              />
              <Button
                size="icon-sm"
                variant="text"
                aria-label={t('channelAnnouncementsPanelLabels.previewTitle', {
                  title: clip.title,
                })}
                onClick={() => void preview(clip)}
              >
                <PlayIcon size={16} />
              </Button>
              <EditIconButton
                variant="text"
                label={t('channelAnnouncementsPanelLabels.editTitle', {
                  title: clip.title,
                })}
                disabled={clip.renderStatus === 'PROCESSING'}
                onClick={() => void openEditor(clip)}
              />
              <Button
                size="icon-sm"
                variant="text"
                aria-label={t('channelAnnouncementsPanelLabels.deleteTitle', {
                  title: clip.title,
                })}
                onClick={() => {
                  setDeleteError('');
                  setPendingDelete(clip);
                }}
              >
                <Trash2Icon className="text-accent-red-strong" size={16} />
              </Button>
              <details className="basis-full text-xs">
                <summary className="cursor-pointer">
                  {t('channelAnnouncementsPanel.pageMusic')}
                </summary>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busyId !== null || clip.renderStatus !== 'READY'}
                  onClick={() => void pageMusic(clip)}
                >
                  {clip.isProfileBackground
                    ? t('channelAnnouncementsPanelStates.removePageMusic')
                    : t('channelAnnouncementsPanelStates.useAsPageMusic')}
                </Button>
              </details>
              {previewId === clip.id &&
                (previewUrl ? (
                  <audio
                    src={previewUrl}
                    aria-label={t(
                      'channelAnnouncementsPanelLabels.previewTitle',
                      { title: clip.title },
                    )}
                    controls
                    autoPlay
                    className="w-full"
                  />
                ) : (
                  <p role="status">
                    {t('channelAnnouncementsPanel.loadingPreview')}
                  </p>
                ))}
            </li>
          ))}
        </ul>
      )}
      <Dialog.Root
        isOpen={actionModal === 'upload'}
        onClose={() => !uploading && setActionModal(null)}
        className="max-w-lg"
      >
        <Dialog.Title>
          {t('channelAnnouncementsPanel.uploadAudio')}
        </Dialog.Title>
        <Dialog.Description>
          {i18n.t('web:batch52.clipAudioHint')}
        </Dialog.Description>
        <div className="mt-4">
          <FilePicker
            accept="audio/*,.wav,.flac,.aiff,.aif"
            disabled={uploading}
            labels={{
              title: uploading
                ? t('channelAnnouncementsPanelStates.uploadingClip')
                : t('channelAnnouncementsPanelStates.uploadAudio'),
              description: i18n.t('web:batch52.clipAudioHint'),
              browse: uploading
                ? t('channelAnnouncementsPanelStates.uploading')
                : t('channelAnnouncementsPanelStates.chooseAudio'),
            }}
            onFiles={(files) => {
              if (files[0]) {
                void upload(files[0]);
              }
            }}
          />
        </div>
      </Dialog.Root>
      <Dialog.Root
        isOpen={actionModal === 'record'}
        onClose={() => !uploading && setActionModal(null)}
        className="max-w-xl"
      >
        <Dialog.Title>
          {t('channelAnnouncementsPanel.recordVoice')}
        </Dialog.Title>
        <div className="mt-4">
          <VoiceRecorder
            disabled={uploading}
            onUse={(file) => void upload(file)}
          />
        </div>
      </Dialog.Root>
      {editor && (
        <ClipEditorDialog
          key={editor.id}
          clip={editor}
          programs={programs}
          onClose={() => {
            setEditor(null);
            reload();
          }}
          onSaved={() => {
            setEditor(null);
            reload();
            toast.success(i18n.t('web:batch52.clipSaved'));
          }}
        />
      )}
      <Dialog.Root
        isOpen={pendingDelete !== null}
        onClose={() => {
          if (!busyId) {
            setPendingDelete(null);
          }
        }}
      >
        <Dialog.Title>
          {t('channelAnnouncementsPanelText.deleteTitle', {
            title: pendingDelete?.title ?? '',
          })}
        </Dialog.Title>
        <Dialog.Description>
          {pendingDelete?.isProfileBackground
            ? t('channelAnnouncementsPanelText.deleteBodyWithBackground')
            : t('channelAnnouncementsPanelText.deleteBody')}
        </Dialog.Description>
        {deleteError && <InlineError>{deleteError}</InlineError>}
        <Dialog.Actions>
          <Button
            variant="secondary"
            disabled={busyId !== null}
            onClick={() => setPendingDelete(null)}
          >
            {t('channelAnnouncementsPanel.cancel')}
          </Button>
          <Button
            intent="danger"
            disabled={busyId !== null}
            onClick={() => void remove()}
          >
            {busyId
              ? t('channelAnnouncementsPanelStates.deleting')
              : t('channelAnnouncementsPanelStates.delete')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </section>
  );
}
