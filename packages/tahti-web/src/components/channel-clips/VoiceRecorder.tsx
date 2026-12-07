import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Select } from '@tahti-player/ui';

import {
  ClipRecorderError,
  remainingRecordingSeconds,
  startClipRecording,
  type ClipRecording,
} from './clipRecorder';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function VoiceRecorder({
  onUse,
  disabled = false,
}: {
  onUse: (file: File) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('default');
  const [state, setState] = useState<
    'idle' | 'starting' | 'recording' | 'stopping'
  >('idle');
  const [take, setTake] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  const opening = useRef<AbortController | null>(null);
  const recording = useRef<ClipRecording | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      opening.current?.abort();
      recording.current?.cancel();
      recording.current = null;
    };
  }, []);
  useEffect(() => {
    if (!take) {
      setUrl('');
      return;
    }
    const next = URL.createObjectURL(take);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [take]);

  const message = (err: unknown) => {
    if (err instanceof ClipRecorderError) {
      return err.code === 'unsupported'
        ? t('studio:voiceRecorderBatch31.unsupportedBrowser')
        : t('studio:voiceRecorderBatch31.stoppedUnexpectedly');
    }
    return err instanceof Error || err instanceof DOMException
      ? err.message
      : t('studio:voiceRecorderBatch31.couldNotStart');
  };

  const finish = async () => {
    const session = recording.current;
    if (!session) {
      return;
    }
    setState('stopping');
    try {
      const file = await session.stop();
      if (!mounted.current) {
        return;
      }
      if (file) {
        setTake(file);
      } else {
        setError(t('studio:voiceRecorderBatch31.noVoiceCaptured'));
      }
    } catch (err) {
      if (mounted.current) {
        setError(message(err));
      }
    } finally {
      recording.current = null;
      if (mounted.current) {
        setState('idle');
        setLevel(0);
      }
    }
  };

  const record = async () => {
    setState('starting');
    setError('');
    setSeconds(0);
    setLevel(0);
    const controller = new AbortController();
    opening.current = controller;
    try {
      const session = await startClipRecording({
        deviceId: deviceId === 'default' ? undefined : deviceId,
        signal: controller.signal,
        onProgress: (progress) => {
          if (mounted.current) {
            setSeconds(progress.seconds);
            setRemaining(progress.remainingSeconds);
            setLevel(progress.level);
          }
        },
        onLimit: () => void finish(),
        onEnded: () => void finish(),
      });
      opening.current = null;
      if (!mounted.current) {
        session.cancel();
        return;
      }
      recording.current = session;
      setRemaining(remainingRecordingSeconds(0, session.sampleRate));
      setState('recording');
      void navigator.mediaDevices
        .enumerateDevices()
        .then((list) => {
          if (mounted.current) {
            setDevices(list.filter((d) => d.kind === 'audioinput'));
          }
        })
        .catch(() => undefined);
    } catch (err) {
      opening.current = null;
      if (mounted.current) {
        setState('idle');
        setError(message(err));
      }
    }
  };

  return (
    <div className="border-border flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Select
            label={t('studio:voiceRecorder.microphone')}
            value={deviceId}
            disabled={state !== 'idle' || disabled}
            options={[
              {
                id: 'default',
                label: t('studio:voiceRecorderFields.defaultMicrophone'),
              },
              ...devices
                .filter((d) => d.deviceId && d.deviceId !== 'default')
                .map((d, i) => ({
                  id: d.deviceId,
                  label:
                    d.label ||
                    t('studio:voiceRecorderBatch31.microphoneN', { n: i + 1 }),
                })),
            ]}
            onValueChange={setDeviceId}
          />
        </div>
        <Button
          disabled={disabled || state === 'starting' || state === 'stopping'}
          onClick={() =>
            state === 'recording' ? void finish() : void record()
          }
        >
          {state === 'recording'
            ? t('studio:voiceRecorderBatch31.stopRecording')
            : state === 'starting'
              ? t('studio:voiceRecorderBatch31.openingMicrophone')
              : state === 'stopping'
                ? t('studio:voiceRecorderBatch31.finishing')
                : take
                  ? t('studio:voiceRecorderStates.recordAnotherTake')
                  : t('studio:voiceRecorderStates.recordVoice')}
        </Button>
      </div>
      {state === 'recording' && (
        <div role="status" className="flex items-center gap-3 text-sm">
          <span>
            {t('studio:voiceRecorderBatch31.recordingSeconds', {
              seconds: Math.floor(seconds),
            })}
          </span>
          <span>
            {t('studio:voiceRecorderBatch31.timeLeft', {
              time: clock(remaining),
            })}
          </span>
          <meter
            aria-label={t('studio:voiceRecorder.microphoneLevel')}
            min={0}
            max={1}
            value={level}
          />
          <span>
            {level >= 0.98 ? t('studio:voiceRecorderLeftovers.tooLoud') : ''}
          </span>
        </div>
      )}
      <p className="text-foreground-secondary text-xs">
        {t('studio:voiceRecorderBatch31.limitsHint')}
      </p>
      {url && (
        <>
          <audio
            aria-label={t('studio:voiceRecorder.recordedVoicePreview')}
            src={url}
            controls
          />
          <Button
            disabled={disabled || state !== 'idle'}
            onClick={() => {
              if (take) {
                onUse(take);
              }
            }}
          >
            {t('studio:voiceRecorder.useRecording')}
          </Button>
        </>
      )}
      {error && <InlineError>{error}</InlineError>}
    </div>
  );
}
