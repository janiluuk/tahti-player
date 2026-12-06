import { PauseIcon, PlayIcon, PlusIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { encodeWav } from '@tahti-player/audio-editor';
import { renderTakeMorph, type MorphCurve } from '@tahti-player/audio-rack';
import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  InlineLoader,
  Select,
  Slider,
  Toggle,
} from '@tahti-player/ui';

import {
  fetchSoundVersions,
  fetchVersionDownloadUrl,
  type SoundVersion,
} from '../../../api/sound-versions';
import { PageEmpty } from '../../../components/PageStates';
import {
  defaultMorphPair,
  metamorphClipName,
  MORPH_CURVE_LABELS,
  morphableVersions,
} from '../../../lib/takeMetamorph';
import { studioT } from '../../../lib/webT';

export type TakeLoader = (
  soundId: string,
  versionId: string,
  ctx: BaseAudioContext,
) => Promise<AudioBuffer>;

const loadTakeFromApi: TakeLoader = async (soundId, versionId, ctx) => {
  const link = await fetchVersionDownloadUrl(soundId, versionId);
  if (!link.ok) {
    throw new Error(link.error);
  }
  const res = await fetch(link.url, { credentials: 'include' });
  if (!res.ok) {
    throw new Error(
      studioT()('studio:takeMetamorphDialogLeftovers.couldNotDownloadVersion', {
        status: res.status,
      }),
    );
  }
  return ctx.decodeAudioData(await res.arrayBuffer());
};

function curveOptions() {
  return (Object.keys(MORPH_CURVE_LABELS) as MorphCurve[]).map((id) => ({
    id,
    label: MORPH_CURVE_LABELS[id],
  }));
}

type Rendered = { key: string; buffer: AudioBuffer };

/**
 * Pick two versions of a sound, morph the second one's grains into the first
 * one's timeline, preview the result and drop it onto a new Multitrack lane.
 */
export function TakeMetamorphDialog({
  isOpen,
  onClose,
  soundId,
  onAddClip,
  loadTake = loadTakeFromApi,
}: {
  isOpen: boolean;
  onClose: () => void;
  soundId: string;
  onAddClip: (blob: Blob, name: string) => void | Promise<void>;
  loadTake?: TakeLoader;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [versions, setVersions] = useState<SoundVersion[] | null>(null);
  const [hostId, setHostId] = useState('');
  const [donorId, setDonorId] = useState('');
  const [amountPct, setAmountPct] = useState(50);
  const [curve, setCurve] = useState<MorphCurve>('equal-power');
  const [rising, setRising] = useState(false);
  const [busy, setBusy] = useState<'render' | 'add' | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const takesRef = useRef(new Map<string, Promise<AudioBuffer>>());
  const renderedRef = useRef<Rendered | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let cancelled = false;
    setVersions(null);
    fetchSoundVersions(soundId)
      .then((r) => {
        if (cancelled) {
          return;
        }
        const ready = morphableVersions(r.data);
        setVersions(ready);
        const pair = defaultMorphPair(ready);
        setHostId(pair?.hostId ?? '');
        setDonorId(pair?.donorId ?? '');
      })
      .catch(() => {
        if (!cancelled) {
          setVersions([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, soundId]);

  const stopPreview = () => {
    sourceRef.current?.stop();
    sourceRef.current = null;
    setPreviewing(false);
  };

  useEffect(() => {
    const takes = takesRef.current;
    return () => {
      sourceRef.current?.stop();
      void ctxRef.current?.close();
      ctxRef.current = null;
      takes.clear();
    };
  }, []);

  const host = versions?.find((v) => v.id === hostId) ?? null;
  const donor = versions?.find((v) => v.id === donorId) ?? null;
  const settings = useMemo(
    () => ({
      amount: amountPct / 100,
      curve,
      sweep: rising ? ('rise' as const) : ('hold' as const),
    }),
    [amountPct, curve, rising],
  );
  const settingsKey = `${hostId}|${donorId}|${amountPct}|${curve}|${rising}`;
  const samePick = Boolean(hostId) && hostId === donorId;
  const canRender = Boolean(host && donor) && !samePick && busy === null;

  const audioCtx = () => {
    ctxRef.current ??= new AudioContext();
    return ctxRef.current;
  };

  const take = (versionId: string) => {
    let pending = takesRef.current.get(versionId);
    if (!pending) {
      pending = loadTake(soundId, versionId, audioCtx());
      pending.catch(() => takesRef.current.delete(versionId));
      takesRef.current.set(versionId, pending);
    }
    return pending;
  };

  const render = async (): Promise<AudioBuffer> => {
    if (renderedRef.current?.key === settingsKey) {
      return renderedRef.current.buffer;
    }
    const [hostBuf, donorBuf] = await Promise.all([
      take(hostId),
      take(donorId),
    ]);
    const buffer = await renderTakeMorph(hostBuf, donorBuf, settings);
    renderedRef.current = { key: settingsKey, buffer };
    return buffer;
  };

  const run = async (kind: 'render' | 'add', job: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await job();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('studio:takeMetamorphDialogLeftovers.morphFailed'),
      );
    } finally {
      setBusy(null);
    }
  };

  const preview = () =>
    run('render', async () => {
      stopPreview();
      const buffer = await render();
      const ctx = audioCtx();
      await ctx.resume();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.onended = () => {
        if (sourceRef.current === src) {
          sourceRef.current = null;
          setPreviewing(false);
        }
      };
      src.start();
      sourceRef.current = src;
      setPreviewing(true);
    });

  const addToMultitrack = () =>
    run('add', async () => {
      if (!host || !donor) {
        return;
      }
      stopPreview();
      const buffer = await render();
      const name = metamorphClipName(host, donor, settings);
      await onAddClip(encodeWav(buffer), name);
      toast.success(i18n.t('studio:toasts.addedNamedToMultitrack', { name }));
      onClose();
    });

  const versionOptions = (versions ?? []).map((v) => ({
    id: v.id,
    label: `v${v.versionNumber}${v.versionLabel ? ` · ${v.versionLabel}` : ''}${v.isActive ? t('studio:takeMetamorphDialogLeftovers.live') : ''}`,
  }));

  const close = () => {
    stopPreview();
    onClose();
  };

  return (
    <Dialog.Root isOpen={isOpen} onClose={close} className="max-w-xl">
      <Dialog.Title>
        {t('studio:takeMetamorph.metamorphBetweenTakes')}
      </Dialog.Title>
      <Dialog.Description>
        {t('studio:takeMetamorph.keepOneVersionAposS')}
      </Dialog.Description>
      <div className="mt-4 flex min-w-0 flex-col gap-4">
        {versions === null ? (
          <InlineLoader label={t('studio:takeMetamorph.loadingVersions')} />
        ) : versions.length < 2 ? (
          <PageEmpty
            title={t('studio:empties.twoVersionsNeeded')}
            description={t('studio:empties.uploadOrRenderAnotherRevisionOf')}
          />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label={t('studio:takeMetamorph.keepTheShapeOf')}
                options={versionOptions}
                value={hostId}
                onValueChange={(id) => {
                  stopPreview();
                  setHostId(id);
                }}
              />
              <Select
                label={t('studio:takeMetamorph.bleedInTheSoundOf')}
                options={versionOptions}
                value={donorId}
                error={
                  samePick
                    ? t('studio:takeMetamorphDialogLeftovers.pickTwoDifferent')
                    : undefined
                }
                onValueChange={(id) => {
                  stopPreview();
                  setDonorId(id);
                }}
              />
            </div>
            <Slider
              label={t('studio:takeMetamorph.morphAmount')}
              min={0}
              max={100}
              step={1}
              unit="%"
              value={amountPct}
              onValueChange={setAmountPct}
              showValue
              startLabel={t('studio:takeMetamorphCurves.firstTake')}
              endLabel={t('studio:takeMetamorphCurves.secondTake')}
            />
            <div className="grid items-end gap-3 sm:grid-cols-2">
              <Select
                label={t('studio:takeMetamorph.crossfadeCurve')}
                options={curveOptions()}
                value={curve}
                onValueChange={(id) => setCurve(id as MorphCurve)}
              />
              <div className="flex items-center gap-3 pb-2">
                <Toggle
                  checked={rising}
                  onChange={setRising}
                  label={t('studio:takeMetamorph.riseAcrossTheTrack')}
                />
                <span className="text-sm">
                  {t('studio:takeMetamorph.riseAcrossTheTrack')}
                  <span className="text-foreground-secondary block text-xs">
                    {t('studio:takeMetamorph.startAsTheFirstTake')}
                  </span>
                </span>
              </div>
            </div>
            {error ? (
              <InlineError>{error}</InlineError>
            ) : busy === 'render' ? (
              <p className="text-foreground-secondary text-sm" role="status">
                {t('studio:takeMetamorph.renderingTheMorphInYour')}
              </p>
            ) : null}
          </>
        )}
      </div>
      <Dialog.Actions>
        <Dialog.Close>{t('studio:takeMetamorph.cancel')}</Dialog.Close>
        {previewing ? (
          <Button className="gap-1.5" variant="secondary" onClick={stopPreview}>
            <PauseIcon size={16} aria-hidden />
            {t('studio:takeMetamorph.stopPreview')}
          </Button>
        ) : (
          <Button
            className="gap-1.5"
            variant="secondary"
            disabled={!canRender}
            onClick={() => void preview()}
          >
            <PlayIcon size={16} aria-hidden />
            {t('studio:takeMetamorph.preview')}
          </Button>
        )}
        <Button
          className="gap-1.5"
          disabled={!canRender}
          onClick={() => void addToMultitrack()}
        >
          <PlusIcon size={16} aria-hidden />
          {busy === 'add'
            ? t('studio:takeMetamorphDialogStates.adding')
            : t('studio:takeMetamorphDialogStates.addToMultitrack')}
        </Button>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
