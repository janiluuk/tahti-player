import { useCallback, useEffect, useRef, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  Input,
  Select,
  Slider,
  Toggle,
} from '@tahti-player/ui';

import type { AnnouncementClip } from '../../api/announcements';
import {
  applyClipEdit,
  fetchClipEditorSource,
  ORIGINAL_VOICE,
  previewClipEdit,
  voiceSettingsKey,
  type ClipEditorSource,
  type ClipPlacement,
  type ClipVoiceSettings,
} from '../../api/clip-editor';
import { isForceMock } from '../../api/mode';
import type { ProgrammeItem } from '../../api/studio-extras';
import { EveryNthInput } from '../../views/admin/announcements/EveryNthInput';
import { ConfirmDialog } from '../ConfirmDialog';
import { WaveformSeekbar } from '../tahti/WaveformSeekbar';

const effects = [
  ['removeRumble', 'studio:clipEditorDialogBatch31.removeRumble'],
  ['compress', 'studio:clipEditorDialogBatch31.evenOutVoice'],
  ['deEss', 'studio:clipEditorDialogBatch31.softenS'],
  ['warmth', 'studio:clipEditorDialogBatch31.warmth'],
  ['clarity', 'studio:clipEditorDialogBatch31.clarity'],
  ['normalize', 'studio:clipEditorDialogBatch31.matchChannelVolume'],
] as const;

const presets = [
  ['original', 'studio:clipEditorDialogBatch31.presetOriginal'],
  ['natural', 'studio:clipEditorDialogBatch31.presetNatural'],
  ['warm', 'studio:clipEditorDialogBatch31.presetWarm'],
  ['radio', 'studio:clipEditorDialogBatch31.presetRadio'],
] as const;

export function ClipEditorDialog({
  clip,
  programs,
  onClose,
  onSaved,
}: {
  clip: AnnouncementClip;
  programs: ProgrammeItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [source, setSource] = useState<ClipEditorSource | null>(null);
  const [settings, setSettings] = useState<ClipVoiceSettings>({
    ...ORIGINAL_VOICE,
    startSec: 0,
    endSec: clip.durationSec ?? 0,
    fadeInSec: 0,
    fadeOutSec: 0,
  });
  const [title, setTitle] = useState(clip.title);
  const [placement, setPlacement] = useState<ClipPlacement>({
    placement: clip.placement ?? 'BETWEEN',
    targetSoundId: clip.targetSoundId ?? null,
    scheduleMode: clip.scheduleMode ?? 'AFTER_EVERY',
    everyNth: clip.everyNth ?? 3,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState('');
  const [mode, setMode] = useState<'original' | 'processed'>('original');
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [position, setPosition] = useState(0);
  const [loop, setLoop] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const comparePosition = useRef<number | null>(null);
  const switchMode = (next: 'original' | 'processed') => {
    comparePosition.current =
      (audio.current?.currentTime ?? 0) +
      (mode === 'processed' ? settings.startSec : 0);
    audio.current?.pause();
    setMode(next);
  };
  const alive = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = await fetchClipEditorSource(clip.id);
      if (!alive.current) {
        return;
      }
      setSource(next);
      const saved = next.draftSettings ?? next.editorSettings;
      if (saved) {
        setSettings(saved);
      }
      if (next.draftSettings && next.draftStatus === 'READY') {
        setPreviewKey(voiceSettingsKey(next.draftSettings));
      }
      if (next.draftStatus === 'PROCESSING') {
        setPending(next.renderToken);
      }
    } catch (err) {
      if (alive.current) {
        setError(
          err instanceof Error
            ? err.message
            : t('studio:clipEditorDialogLeftovers.couldNotLoadAudio'),
        );
      }
    } finally {
      if (alive.current) {
        setLoading(false);
      }
    }
  }, [clip.id]);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  useEffect(() => {
    if (!pending) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await fetchClipEditorSource(clip.id);
        if (cancelled) {
          return;
        }
        if (next.renderToken !== pending) {
          throw new Error(t('studio:clipEditorDialogBatch31.editedElsewhere'));
        }
        setSource(next);
        if (next.draftStatus === 'ERROR') {
          throw new Error(
            t('studio:clipEditorDialogBatch31.previewRenderFailed'),
          );
        }
        if (next.draftStatus === 'READY') {
          setPending(null);
          setMode('processed');
          setPreviewKey(voiceSettingsKey(next.draftSettings));
        } else {
          timer = setTimeout(() => void poll(), 2000);
        }
      } catch (err) {
        if (!cancelled) {
          setPending(null);
          setError(
            err instanceof Error
              ? err.message
              : t('studio:clipEditorDialogLeftovers.couldNotCheckPreview'),
          );
        }
      }
    };
    timer = setTimeout(() => void poll(), 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [clip.id, pending]);

  useEffect(() => {
    if (!source?.originalUrl || !globalThis.AudioContext) {
      return;
    }
    const controller = new AbortController();
    const ctx = new AudioContext();
    void fetch(source.originalUrl, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) {
          throw new Error(i18n.t('web:batch57.waveformUnavailable'));
        }
        return r.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => {
        if (controller.signal.aborted) {
          return;
        }
        setDuration(buffer.duration);
        const data = buffer.getChannelData(0);
        setPeaks(
          Array.from({ length: 160 }, (_, i) => {
            let peak = 0;
            for (
              let j = Math.floor((i * data.length) / 160);
              j < ((i + 1) * data.length) / 160;
              j++
            ) {
              peak = Math.max(peak, Math.abs(data[j] ?? 0));
            }
            return Math.min(255, Math.round(peak * 255));
          }),
        );
        setSettings((s) =>
          s.endSec > 0 ? s : { ...s, endSec: buffer.duration },
        );
      })
      .catch(() => undefined)
      .finally(() => {
        if (ctx.state !== 'closed') {
          void ctx.close();
        }
      });
    return () => {
      controller.abort();
      if (ctx.state !== 'closed') {
        void ctx.close();
      }
    };
  }, [source?.originalUrl]);

  const update = (patch: Partial<ClipVoiceSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
    setDirty(true);
    setMode('original');
    audio.current?.pause();
  };
  const valid =
    Object.values(settings).every(
      (v) => typeof v === 'boolean' || Number.isFinite(v),
    ) &&
    settings.startSec >= 0 &&
    settings.endSec > settings.startSec &&
    settings.endSec <= (duration || 600) + 0.05 &&
    settings.fadeInSec >= 0 &&
    settings.fadeOutSec >= 0 &&
    settings.fadeInSec <= 30 &&
    settings.fadeOutSec <= 30 &&
    settings.fadeInSec + settings.fadeOutSec <=
      settings.endSec - settings.startSec;
  const previewReady =
    source?.draftStatus === 'READY' &&
    Boolean(source.draftUrl) &&
    previewKey === voiceSettingsKey(settings) &&
    !pending;
  const missingTarget =
    placement.placement !== 'BETWEEN' &&
    !programs.some((p) => p.id === placement.targetSoundId);
  const renderPreview = async () => {
    setBusy(true);
    setError('');
    setPreviewKey('');
    audio.current?.pause();
    try {
      const result = await previewClipEdit(clip.id, settings);
      setPending(result.renderToken);
      setDirty(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('studio:clipEditorDialogLeftovers.couldNotGeneratePreview'),
      );
    } finally {
      setBusy(false);
    }
  };
  const save = async (isEnabled: boolean) => {
    if (!source?.renderToken || !previewReady) {
      return;
    }
    setBusy(true);
    setError('');
    audio.current?.pause();
    try {
      await applyClipEdit(clip.id, {
        ...placement,
        title,
        isEnabled,
        renderToken: source.renderToken,
      });
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('studio:clipEditorDialogLeftovers.couldNotSaveClip'),
      );
    } finally {
      if (alive.current) {
        setBusy(false);
      }
    }
  };
  const audioUrl =
    mode === 'processed' && previewReady
      ? source?.draftUrl
      : source?.originalUrl;

  return (
    <>
      <Dialog.Root
        isOpen
        onClose={() => {
          if (!busy) {
            if (dirty) {
              setDiscard(true);
            } else {
              onClose();
            }
          }
        }}
        className="max-w-3xl"
      >
        <Dialog.Title>{t('studio:clipEditor.editClip')}</Dialog.Title>
        {isForceMock() && (
          <p role="status" className="text-sm">
            {t('studio:clipEditor.offlineDemoProcessingIsSimulated')}
          </p>
        )}
        <Dialog.Description>
          {t('studio:clipEditor.trimPolishYourVoiceAnd')}
        </Dialog.Description>
        {loading ? (
          <p role="status">{t('studio:clipEditor.loadingAudio')}</p>
        ) : !source ? (
          <Button variant="secondary" onClick={() => void load()}>
            {t('studio:clipEditor.retry')}
          </Button>
        ) : (
          <div className="mt-4 flex flex-col gap-5">
            <section
              className="flex flex-col gap-3"
              aria-label={t('studio:clipEditor.audio')}
            >
              <h3 className="font-bold">
                {t('studio:clipEditorDialogBatch31.stepAudio')}
              </h3>
              <Input
                label={t('studio:clipEditor.clipTitle')}
                value={title}
                maxLength={120}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
              />
              <WaveformSeekbar
                trackId={clip.id}
                peaks={peaks}
                progress={duration ? position / duration : 0}
                durationSec={duration}
                label={t('studio:clipEditor.clipWaveform')}
                markers={
                  duration
                    ? [
                        { fraction: settings.startSec / duration },
                        { fraction: settings.endSec / duration },
                      ]
                    : []
                }
                onSeek={(fraction) => {
                  if (audio.current) {
                    audio.current.currentTime =
                      mode === 'original'
                        ? fraction * duration
                        : Math.max(0, fraction * duration - settings.startSec);
                  }
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={mode === 'original' ? undefined : 'secondary'}
                  onClick={() => {
                    switchMode('original');
                  }}
                >
                  {t('studio:clipEditor.original')}
                </Button>
                <Button
                  size="sm"
                  disabled={!previewReady}
                  variant={mode === 'processed' ? undefined : 'secondary'}
                  onClick={() => {
                    switchMode('processed');
                  }}
                >
                  {t('studio:clipEditor.processed')}
                </Button>
                <Toggle
                  label={t('studio:clipEditor.loopSelection')}
                  showLabel
                  checked={loop}
                  onChange={setLoop}
                />
              </div>
              <audio
                key={audioUrl}
                ref={audio}
                src={audioUrl ?? undefined}
                controls
                aria-label={
                  mode === 'original'
                    ? t('studio:clipEditorDialogStates.originalPreview')
                    : t('studio:clipEditorDialogStates.processedPreview')
                }
                className="w-full"
                onLoadedMetadata={(e) => {
                  const mediaDuration = e.currentTarget.duration;
                  if (comparePosition.current !== null) {
                    e.currentTarget.currentTime = Math.max(
                      0,
                      Math.min(
                        e.currentTarget.duration,
                        comparePosition.current -
                          (mode === 'processed' ? settings.startSec : 0),
                      ),
                    );
                    comparePosition.current = null;
                  }
                  if (mode === 'original' && Number.isFinite(mediaDuration)) {
                    setDuration(mediaDuration);
                    setSettings((s) =>
                      s.endSec > 0 &&
                      (dirty || source.draftSettings || source.editorSettings)
                        ? s
                        : { ...s, endSec: mediaDuration },
                    );
                  }
                }}
                onPlay={(e) => {
                  if (
                    mode === 'original' &&
                    (e.currentTarget.currentTime < settings.startSec ||
                      e.currentTarget.currentTime >= settings.endSec)
                  ) {
                    e.currentTarget.currentTime = settings.startSec;
                  }
                }}
                onTimeUpdate={(e) => {
                  const player = e.currentTarget;
                  setPosition(
                    player.currentTime +
                      (mode === 'processed' ? settings.startSec : 0),
                  );
                  if (
                    mode === 'original' &&
                    player.currentTime >= settings.endSec
                  ) {
                    if (!loop) {
                      player.pause();
                    }
                    player.currentTime = settings.startSec;
                  }
                }}
                onEnded={(e) => {
                  if (loop) {
                    e.currentTarget.currentTime =
                      mode === 'original' ? settings.startSec : 0;
                    void e.currentTarget.play().catch(() => undefined);
                  }
                }}
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    [
                      'startSec',
                      t('studio:clipEditorDialogBatch31.startSeconds'),
                    ],
                    ['endSec', t('studio:clipEditorDialogBatch31.endSeconds')],
                    [
                      'fadeInSec',
                      t('studio:clipEditorDialogBatch31.fadeInSeconds'),
                    ],
                    [
                      'fadeOutSec',
                      t('studio:clipEditorDialogBatch31.fadeOutSeconds'),
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <Input
                    key={key}
                    type="number"
                    inputMode="decimal"
                    enterKeyHint="done"
                    label={label}
                    min={0}
                    step={0.01}
                    value={settings[key]}
                    onChange={(e) =>
                      update({
                        [key]:
                          e.target.value === '' ? NaN : Number(e.target.value),
                      })
                    }
                  />
                ))}
              </div>
              {duration > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {(['startSec', 'endSec'] as const).map((key) => (
                    <Slider
                      key={key}
                      label={
                        key === 'startSec'
                          ? t('studio:clipEditorDialogStates.trimStart')
                          : t('studio:clipEditorDialogStates.trimEnd')
                      }
                      min={0}
                      max={duration}
                      step={0.01}
                      value={Number.isFinite(settings[key]) ? settings[key] : 0}
                      formatValue={(seconds) => `${seconds.toFixed(2)} s`}
                      showFooter={false}
                      onValueChange={(seconds) => update({ [key]: seconds })}
                    />
                  ))}
                </div>
              )}
              <p className="text-foreground-secondary text-xs">
                {t('studio:clipEditor.yourOriginalStaysUnchangedProcessed')}
              </p>
              <a
                href={source.originalUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm underline"
              >
                {t('studio:clipEditor.openOriginalAudio')}
              </a>
            </section>
            <section
              className="flex flex-col gap-3"
              aria-label={t('studio:clipEditor.voiceSound')}
            >
              <h3 className="font-bold">
                {t('studio:clipEditorDialogBatch31.stepVoice')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {presets.map(([preset, labelKey]) => (
                  <Button
                    key={preset}
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      update({
                        ...ORIGINAL_VOICE,
                        ...(preset !== 'original'
                          ? {
                              removeRumble: true,
                              compress: true,
                              deEss: true,
                              normalize: true,
                            }
                          : {}),
                        warmth: preset === 'warm',
                        clarity: preset === 'radio',
                      })
                    }
                  >
                    {t(labelKey)}
                  </Button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {effects.map(([key, labelKey]) => (
                  <Toggle
                    key={key}
                    label={t(labelKey)}
                    showLabel
                    checked={settings[key]}
                    onChange={(value) => update({ [key]: value })}
                  />
                ))}
              </div>
              <p className="text-foreground-secondary text-xs">
                {t('studio:clipEditorDialogBatch31.matchVolumeHint')}
              </p>
              {!valid && (
                <InlineError>
                  {t('studio:clipEditor.chooseAValidStartAnd')}
                </InlineError>
              )}
              <Button
                variant="secondary"
                disabled={!valid || busy || Boolean(pending)}
                onClick={() => void renderPreview()}
              >
                {pending
                  ? t('studio:clipEditorDialogBatch31.renderingPreview')
                  : busy
                    ? t('studio:clipEditorDialogStates.working')
                    : t('studio:clipEditorDialogStates.generatePreview')}
              </Button>
              <p role="status" className="text-sm">
                {pending
                  ? t('studio:clipEditorDialogBatch31.onAirUnchanged')
                  : previewReady
                    ? t(
                        'studio:clipEditorDialogStates.previewReadyListenToProcessed',
                      )
                    : t('studio:clipEditorDialogStates.generateAPreviewToHear')}
              </p>
            </section>
            <section
              className="flex flex-col gap-3"
              aria-label={t('studio:clipEditor.placement')}
            >
              <h3 className="font-bold">
                {t('studio:clipEditorDialogBatch31.stepWhen')}
              </h3>
              <Select
                label={t('studio:clipEditor.placement')}
                value={placement.placement}
                options={[
                  {
                    id: 'BETWEEN',
                    label: t('studio:clipEditorDialog.betweenPrograms'),
                  },
                  {
                    id: 'BEFORE',
                    label: t('studio:clipEditorDialog.beforeAProgram'),
                  },
                  {
                    id: 'AFTER',
                    label: t('studio:clipEditorDialog.afterAProgram'),
                  },
                ]}
                onValueChange={(value) => {
                  setPlacement((p) => ({
                    ...p,
                    placement: value as ClipPlacement['placement'],
                  }));
                  setDirty(true);
                }}
              />
              {placement.placement === 'BETWEEN' ? (
                <>
                  <Select
                    label={t('studio:clipEditor.frequency')}
                    value={placement.scheduleMode}
                    options={[
                      {
                        id: 'AFTER_EVERY',
                        label: t('studio:clipEditorDialog.afterEveryProgram'),
                      },
                      {
                        id: 'EVERY_NTH',
                        label: t('studio:clipEditorDialog.everyNPrograms'),
                      },
                      {
                        id: 'RANDOM',
                        label: t('studio:clipEditorDialog.occasionallyRandom'),
                      },
                    ]}
                    onValueChange={(value) => {
                      setPlacement((p) => ({
                        ...p,
                        scheduleMode: value as ClipPlacement['scheduleMode'],
                      }));
                      setDirty(true);
                    }}
                  />
                  {placement.scheduleMode === 'EVERY_NTH' && (
                    <EveryNthInput
                      value={placement.everyNth ?? 3}
                      onCommit={(everyNth) => {
                        setPlacement((p) => ({ ...p, everyNth }));
                        setDirty(true);
                      }}
                    />
                  )}
                </>
              ) : (
                <Select
                  label={t('studio:clipEditor.program')}
                  value={placement.targetSoundId ?? ''}
                  placeholder={t('studio:clipEditor.chooseAProgram')}
                  options={programs.map((p) => ({ id: p.id, label: p.title }))}
                  onValueChange={(value) => {
                    setPlacement((p) => ({ ...p, targetSoundId: value }));
                    setDirty(true);
                  }}
                />
              )}
              {missingTarget && (
                <InlineError>
                  {t('studio:clipEditor.chooseAProgramCurrentlyIn')}
                </InlineError>
              )}
              <p className="text-foreground-secondary text-xs">
                {t('studio:clipEditorDialogText.programsHint')}
              </p>
            </section>
          </div>
        )}
        {error && <InlineError className="mt-3">{error}</InlineError>}
        <Dialog.Actions>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => (dirty ? setDiscard(true) : onClose())}
          >
            {t('studio:clipEditor.close')}
          </Button>
          <Button
            variant="secondary"
            disabled={busy || !previewReady || missingTarget || !title.trim()}
            onClick={() => void save(false)}
          >
            {t('studio:clipEditor.saveInactive')}
          </Button>
          <Button
            disabled={busy || !previewReady || missingTarget || !title.trim()}
            onClick={() => void save(true)}
          >
            {t('studio:clipEditor.saveAmpActivate')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
      <ConfirmDialog
        isOpen={discard}
        title={t('studio:clipEditor.leaveTheClipEditor')}
        description={t('studio:clipEditor.unsavedTitleAndPlacementChanges')}
        confirmLabel={t('studio:clipEditor.leaveEditor')}
        destructive
        onCancel={() => setDiscard(false)}
        onConfirm={onClose}
      />
    </>
  );
}
