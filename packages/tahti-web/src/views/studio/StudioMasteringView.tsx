import { Link } from '@tanstack/react-router';
import { DownloadIcon, SaveIcon, SlidersHorizontalIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  AbCompare,
  Button,
  ButtonAnchor,
  FilePicker,
  InlineError,
  Loader,
  Tabs,
  ViewShell,
  Waveform,
} from '@tahti-player/ui';

import {
  fetchMastering,
  saveMastering,
  startMastering,
  type MasteringJob,
} from '../../api/mastering';
import { activateSoundVersion } from '../../api/sound-versions';
import { fetchEditorSource } from '../../api/studio';
import type { EditorSource } from '../../api/studio-types';
import { fetchTrackRowPeaks } from '../../api/trackRowPeaks';
import { PageBackLink } from '../../components/PageBackLink';
import { PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

const POLL_MS = 3000;

const running = (job: MasteringJob | null) =>
  job?.status === 'PENDING' || job?.status === 'PROCESSING';

export function StudioMasteringView({ soundId }: { soundId: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    data: source,
    loading,
    refreshing,
    error: loadError,
    retry,
  } = useSnapshotFetch<EditorSource>(`mastering-source:${soundId}`, async () =>
    apiResult(await fetchEditorSource(soundId)),
  );
  const [job, setJob] = useState<MasteringJob | null>(null);
  const [jobLoaded, setJobLoaded] = useState(false);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState(false);
  const [live, setLive] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tab, setTab] = useState<'reference' | 'compare'>('reference');
  const readyJobId = job?.status === 'READY' ? job.id : null;
  useEffect(() => {
    if (readyJobId) {
      setTab('compare');
    }
  }, [readyJobId]);

  useEffect(() => {
    let cancelled = false;
    void fetchMastering(soundId).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setJob(result.data);
      }
      setJobLoaded(true);
    });
    void fetchTrackRowPeaks([soundId]).then((byId) => {
      if (!cancelled) {
        setPeaks(byId[soundId] ?? null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [soundId]);

  const jobRunning = running(job);
  useEffect(() => {
    if (!jobRunning) {
      return;
    }
    const timer = window.setInterval(() => {
      void fetchMastering(soundId).then((result) => {
        if (result.ok) {
          setJob(result.data);
        }
      });
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [jobRunning, soundId]);

  const start = async () => {
    if (!referenceFile) {
      return;
    }
    setStarting(true);
    setActionError(null);
    setLive(false);
    const result = await startMastering(soundId, referenceFile);
    setStarting(false);
    if (!result.ok) {
      fail(result.error);
      return;
    }
    const latest = await fetchMastering(soundId);
    if (latest.ok) {
      setJob(latest.data);
    }
  };

  const save = async () => {
    if (!job) {
      return;
    }
    setSaving(true);
    setActionError(null);
    const result = await saveMastering(soundId, job.id);
    setSaving(false);
    if (!result.ok) {
      fail(result.error);
      return;
    }
    setJob({ ...job, versionId: result.data.versionId, expiresAt: null });
  };

  const makeLive = async () => {
    if (!job?.versionId) {
      return;
    }
    setActivating(true);
    setActionError(null);
    const result = await activateSoundVersion(soundId, job.versionId);
    setActivating(false);
    if (!result.ok) {
      fail(result.error);
      return;
    }
    setLive(true);
  };

  const fail = (error: string) =>
    setActionError(
      error || t('studio:studioMasteringServer.somethingWentWrong'),
    );

  const busy = starting || jobRunning;
  const compareReady =
    jobLoaded && job?.status === 'READY' && Boolean(job.previewUrl);

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-1 py-2">
        <div className="flex flex-wrap gap-3 text-xs">
          <PageBackLink to="/studio/sounds" label={t('studio.tracks')} />
          <Link
            to="/studio/sounds/$id"
            params={{ id: soundId }}
            search={{ edit: true }}
            className="text-foreground-secondary hover:underline"
          >
            {t('studio:studioMastering.metadata')}
          </Link>
          <Link
            to="/studio/sounds/$id/editor"
            params={{ id: soundId }}
            className="text-foreground-secondary hover:underline"
          >
            {t('studio:studioMastering.audioEditor')}
          </Link>
        </div>

        <ViewShell
          title={t('studio:studioMastering.referenceMastering')}
          classes={{ root: 'px-0 pt-0' }}
        >
          {loading ? (
            <PageLoading label={t('loading.loadingTrack')} />
          ) : loadError || !source ? (
            <PageError
              title={t('studio:loadErrors.couldNotLoadThisTrack')}
              description={
                loadError ??
                t('studio:studioMasteringViewBatch31.sourceUnavailable')
              }
              onRetry={retry}
            />
          ) : (
            <>
              <StudioPanel
                title={source.title}
                description={t('studio:studioMasteringServer.howItWorks')}
              >
                <Waveform
                  className="w-full"
                  peaks={peaks}
                  durationSec={source.durationSec ?? 0}
                  height={48}
                  reflection={false}
                  data-testid="mastering-waveform"
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => void start()}
                    disabled={!referenceFile || busy || refreshing}
                    data-testid="mastering-start"
                  >
                    <SlidersHorizontalIcon
                      size={16}
                      aria-hidden
                      className="mr-1.5"
                    />
                    {t('studio:studioMastering.matchToReference')}
                  </Button>
                  {busy ? (
                    <span
                      role="status"
                      className="text-foreground-secondary flex items-center gap-2 text-sm"
                    >
                      <Loader size="inline" />
                      {starting
                        ? t('studio:studioMasteringServer.uploading')
                        : t('studio:studioMasteringServer.mastering')}
                    </span>
                  ) : referenceFile ? (
                    <span className="text-foreground-secondary truncate text-sm">
                      {referenceFile.name}
                    </span>
                  ) : null}
                </div>
                {job?.status === 'ERROR' ? (
                  <InlineError className="mt-3">
                    {t('studio:studioMasteringServer.failed', {
                      reason: job.errorMessage ?? '',
                    })}
                  </InlineError>
                ) : null}
              </StudioPanel>

              <Tabs
                listClassName="border-border mb-4 flex-wrap gap-1 border-b pb-2"
                selectedIndex={tab === 'compare' && compareReady ? 1 : 0}
                onChange={(index) =>
                  setTab(index === 1 ? 'compare' : 'reference')
                }
                items={[
                  {
                    id: 'reference',
                    label: t('studio:studioMastering.referenceTrack'),
                    content: (
                      <StudioPanel
                        title={t('studio:studioMastering.referenceTrack')}
                        description={t(
                          'studio:studioMastering.aCommerciallyMasteredTrackOr',
                        )}
                      >
                        <FilePicker
                          labels={{
                            title: t(
                              'studio:studioMasteringView.referenceTrack',
                            ),
                            description: t(
                              'studio:studioMasteringView.dropAnAudioFileOr',
                            ),
                            browse: referenceFile
                              ? t(
                                  'studio:studioMasteringViewStates.chooseAnotherFile',
                                )
                              : t(
                                  'studio:studioMasteringViewStates.chooseFile',
                                ),
                          }}
                          accept="audio/*"
                          selectedFiles={referenceFile ? [referenceFile] : []}
                          disabled={busy}
                          onFiles={(files) =>
                            setReferenceFile(files[0] ?? null)
                          }
                        />
                      </StudioPanel>
                    ),
                  },
                  {
                    id: 'compare',
                    label: t('studio:studioMasteringServer.compareTab'),
                    disabled: !compareReady,
                    content:
                      compareReady && job?.previewUrl ? (
                        <StudioPanel
                          title={t('studio:studioMasteringServer.compareTitle')}
                          description={t(
                            'studio:studioMasteringServer.compareHint',
                          )}
                        >
                          <AbCompare
                            a={{
                              label: t('studio:studioMasteringServer.original'),
                              description: t(
                                'studio:studioMasteringServer.originalHint',
                              ),
                              src: source.url,
                            }}
                            b={{
                              label: t('studio:studioMasteringServer.mastered'),
                              description: job.referenceName
                                ? t('studio:studioMasteringServer.masteredTo', {
                                    reference: job.referenceName,
                                  })
                                : undefined,
                              src: job.previewUrl,
                            }}
                            durationSec={source.durationSec ?? 0}
                            peaks={peaks}
                            peaksB={job.peaks}
                            labels={{
                              play: t('studio:studioMasteringServer.play'),
                              pause: t('studio:studioMasteringServer.pause'),
                              compare: t(
                                'studio:studioMasteringServer.compareTitle',
                              ),
                              listening: t(
                                'studio:studioMasteringServer.listening',
                              ),
                            }}
                          />
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            {job.versionId ? (
                              <>
                                <span
                                  className="text-sm font-semibold"
                                  data-testid="mastering-saved"
                                >
                                  {t('studio:studioMasteringServer.saved')}
                                </span>
                                {live ? (
                                  <span className="text-foreground-secondary text-sm">
                                    {t('studio:studioMasteringServer.nowLive')}
                                  </span>
                                ) : (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={activating}
                                    onClick={() => void makeLive()}
                                  >
                                    {t('studio:studioMasteringServer.makeLive')}
                                  </Button>
                                )}
                              </>
                            ) : (
                              <Button
                                onClick={() => void save()}
                                disabled={saving}
                                data-testid="mastering-save"
                              >
                                <SaveIcon
                                  size={16}
                                  aria-hidden
                                  className="mr-1.5"
                                />
                                {t('studio:studioMasteringServer.saveVersion')}
                              </Button>
                            )}
                            <ButtonAnchor
                              href={job.previewUrl}
                              download={`${source.title || 'mastered'}.wav`}
                              size="sm"
                              variant="secondary"
                            >
                              <DownloadIcon
                                size={14}
                                aria-hidden
                                className="mr-1.5"
                              />
                              {t('studio:studioMastering.downloadWav')}
                            </ButtonAnchor>
                          </div>
                          {!job.versionId ? (
                            <p className="text-foreground-secondary mt-2 text-xs">
                              {t('studio:studioMasteringServer.notSavedYet')}
                            </p>
                          ) : null}
                        </StudioPanel>
                      ) : null,
                  },
                ]}
              />

              {actionError ? <InlineError>{actionError}</InlineError> : null}
            </>
          )}
        </ViewShell>
      </div>
    </StudioGate>
  );
}
