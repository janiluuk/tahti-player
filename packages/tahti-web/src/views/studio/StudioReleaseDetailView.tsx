import { useNavigate, useRouterState } from '@tanstack/react-router';
import {
  BarChart3Icon,
  Code2Icon,
  EyeIcon,
  LayersIcon,
  LayoutDashboardIcon,
  Link2Icon,
  ListPlusIcon,
  MusicIcon,
  PartyPopperIcon,
  PlayIcon,
  Trash2Icon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  backButtonCornerClassName,
  BackButtonLink,
  Button,
  ButtonLink,
  EditIconButton,
  OverflowMenu,
  SaveButton,
  Tabs,
  Textarea,
  Tooltip,
} from '@tahti-player/ui';

import { deleteStudioRelease } from '../../api/studio';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CoverArtGenerator } from '../../components/CoverArtGenerator';
import { CoverArtPickerDialog } from '../../components/CoverArtPickerDialog';
import {
  EntitySocialHeader,
  type EntitySocialStat,
} from '../../components/EntitySocialHeader';
import { ImageUrlForm } from '../../components/ImageUrlForm';
import { MusicBrainzRegisterPrompt } from '../../components/MusicBrainzRegisterPrompt';
import { MusicBrainzSubmissionAssistant } from '../../components/MusicBrainzSubmissionAssistant';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { resolveArtworkVisualizerPreset } from '../../lib/artworkVisualizer';
import { releaseDescriptionLines } from '../../lib/releaseDescription';
import { releaseStateLabel, releaseTypeLabel } from '../../lib/releaseLabels';
import { useDominantColor } from '../../lib/useDominantColor';
import {
  RELEASE_DETAIL_TABS,
  releaseDetailTabFromSearch,
  releaseTrackRowId,
  type ReleaseDetailTabId,
} from './release-detail/releaseDetailTabs';
import { ReleaseFingerprintPanel } from './release-detail/ReleaseFingerprintPanel';
import { ReleasePoweredByFooterToggle } from './release-detail/ReleasePoweredByFooterToggle';
import { ReleaseSmartLinksPanel } from './release-detail/ReleaseSmartLinksPanel';
import { ReleaseSmartLinkStats } from './release-detail/ReleaseSmartLinkStats';
import { ReleaseStatsPanel } from './release-detail/ReleaseStatsPanel';
import { ReleaseTrackCreditsPanel } from './release-detail/ReleaseTrackCreditsPanel';
import { ReleaseTracksTable } from './release-detail/ReleaseTracksTable';
import { ReleaseTrackStemsPanel } from './release-detail/ReleaseTrackStemsPanel';
import { ReleaseTrackVersionsPanel } from './release-detail/ReleaseTrackVersionsPanel';
import { useReleaseDetail } from './release-detail/useReleaseDetail';

export function StudioReleaseDetailView({ id }: { id: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    user,
    release,
    setRelease,
    description,
    setDescription,
    loaded,
    loadError,
    retryLoad,
    publishing,
    confirmPublish,
    setConfirmPublish,
    artworkPreview,
    artworkPickerOpen,
    setArtworkPickerOpen,
    applyingArtwork,
    pendingArtworkDelete,
    setPendingArtworkDelete,
    saving,
    detailsExpanded,
    setDetailsExpanded,
    soundsById,
    releaseTracks,
    buildPlayable,
    save,
    publish,
    removeArtwork,
    applyArtwork,
    applyArtworkFromUrl,
    uploadArtworkFile,
    selectReleaseArtwork,
    playFirstTrack,
    updateTrackFingerprint,
  } = useReleaseDetail(id);

  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const coverRgb = useDominantColor(artworkPreview);
  const headerVisualizer =
    release?.visualPreset && release.visualPreset !== 'MINIMAL'
      ? release.visualPreset
      : resolveArtworkVisualizerPreset(id);
  const descriptionLines = releaseDescriptionLines(description);

  const removeRelease = async () => {
    setDeleting(true);
    const result = await deleteStudioRelease(id);
    setDeleting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(i18n.t('studio:toasts.releaseDeleted'));
    void navigate({ to: '/studio/releases' });
  };

  const searchTab = useRouterState({
    select: (s) => {
      const raw = s.location.search;
      if (typeof raw === 'string') {
        return new URLSearchParams(raw).get('tab') ?? undefined;
      }
      if (raw && typeof raw === 'object' && 'tab' in raw) {
        const tab = (raw as { tab?: unknown }).tab;
        return typeof tab === 'string' ? tab : undefined;
      }
      return undefined;
    },
  });
  const activeTab = releaseDetailTabFromSearch(searchTab);
  const selectedIndex = RELEASE_DETAIL_TABS.indexOf(activeTab);

  const setTab = (tab: ReleaseDetailTabId) => {
    void navigate({
      to: '/studio/releases/$id',
      params: { id },
      search: {
        ...(detailsExpanded ? { edit: true as const } : {}),
        ...(tab === 'overview' ? {} : { tab }),
      },
      replace: true,
    });
  };

  const pendingAudioTrackRef = useRef<string | null>(null);

  useEffect(() => {
    const trackId = pendingAudioTrackRef.current;
    if (activeTab !== 'links' || !trackId) {
      return;
    }
    pendingAudioTrackRef.current = null;
    document
      .getElementById(releaseTrackRowId(trackId))
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeTab]);

  // Library-linked tracks take their audio from the sound, so only tracks
  // without a sound get an upload control on the Links tab.
  const openTrackNeedingAudio = () => {
    pendingAudioTrackRef.current =
      release?.tracks?.find((track) => !track.sourceKey && !track.soundId)
        ?.id ?? null;
    setTab('links');
  };

  const headerStats: EntitySocialStat[] =
    release?.tracks && release.tracks.length > 0
      ? [
          {
            key: 'tracks',
            label: t('studio:studioReleaseDetail.tabTracks'),
            value: release.tracks.length,
            icon: MusicIcon,
          },
        ]
      : [];

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout relative flex w-full flex-col gap-6 px-1 py-2">
        <Tooltip
          content={t('studio:studioReleaseDetail.backToReleases')}
          side="right"
          wrapperClassName={backButtonCornerClassName}
        >
          <BackButtonLink
            to="/studio/releases"
            aria-label={t('studio:studioReleaseDetail.backToReleases')}
          />
        </Tooltip>
        {!release ? (
          <StudioPanel>
            {loaded && loadError ? (
              <PageError
                title={t('studio:studioReleaseDetail.loadError')}
                description={loadError}
                onRetry={retryLoad}
              />
            ) : loaded ? (
              <PageEmpty
                headingLevel={1}
                title={t('studio:studioReleaseDetail.notFound')}
                description={t(
                  'studio:studioReleaseDetail.notFoundDescription',
                )}
                action={
                  <ButtonLink
                    to="/studio/releases"
                    size="sm"
                    variant="secondary"
                  >
                    {t('studio:studioReleaseDetail.backToReleases')}
                  </ButtonLink>
                }
              />
            ) : (
              <PageLoading label={t('settingsBody.loading')} />
            )}
          </StudioPanel>
        ) : (
          <>
            {loadError ? (
              <PageErrorBanner
                title={t('pageStates.refreshFailed')}
                description={loadError}
                onRetry={retryLoad}
              />
            ) : null}
            <EntitySocialHeader
              title={release.title}
              imageUrl={artworkPreview}
              imageAlt=""
              onImageClick={
                detailsExpanded ? () => setArtworkPickerOpen(true) : undefined
              }
              onImageDelete={
                detailsExpanded && artworkPreview
                  ? () => setPendingArtworkDelete(true)
                  : undefined
              }
              subtitle={`${releaseTypeLabel(release.type, t)} · ${releaseStateLabel(release.state, t)}`}
              ambient={{ rgb: coverRgb }}
              visualizerPreset={headerVisualizer}
              artworkUrlForVisualizer={artworkPreview}
              stats={headerStats}
              actions={
                <>
                  {detailsExpanded ? (
                    <SaveButton saving={saving} onClick={() => void save()} />
                  ) : null}
                  <EditIconButton
                    label={i18n.t('studio:actions.editDetails')}
                    editing={detailsExpanded}
                    onClick={() => setDetailsExpanded(!detailsExpanded)}
                  />
                  <OverflowMenu
                    label={t('studio:studioReleaseDetail.moreActions')}
                    data-testid="studio-release-more"
                    items={[
                      {
                        id: 'embed',
                        label: t('studio:studioReleaseDetail.openEmbedAria'),
                        icon: <Code2Icon size={14} aria-hidden />,
                        onSelect: () => {
                          void navigate({
                            to: '/r/$slug',
                            params: { slug: release.smartLinkSlug },
                          });
                        },
                      },
                      {
                        id: 'party',
                        label: t(
                          'studio:studioReleaseDetail.schedulePartyAria',
                        ),
                        icon: <PartyPopperIcon size={14} aria-hidden />,
                        disabled: !release.tracks?.length,
                        onSelect: () => {
                          void navigate({
                            to: '/studio/listening-parties/new',
                            search: { releaseId: release.id },
                          });
                        },
                      },
                      {
                        id: 'delete',
                        label: t('studio:studioReleaseDetail.deleteAria'),
                        icon: (
                          <Trash2Icon
                            className="text-accent-red-strong"
                            size={14}
                            aria-hidden
                          />
                        ),
                        destructive: true,
                        disabled: deleting,
                        onSelect: () => setConfirmDelete(true),
                      },
                    ]}
                  />
                </>
              }
              data-testid="studio-release-social-header"
            >
              <Button
                variant="secondary"
                onClick={() => void playFirstTrack()}
                disabled={!release.tracks?.length}
              >
                <PlayIcon size={16} aria-hidden className="mr-1.5" />
                {t('actions.play')}
              </Button>
            </EntitySocialHeader>

            <CoverArtPickerDialog
              isOpen={artworkPickerOpen}
              onClose={() => setArtworkPickerOpen(false)}
              label={t('studio:studioReleaseDetail.artworkLabel')}
              value={artworkPreview}
              upload={uploadArtworkFile}
              onSelect={selectReleaseArtwork}
              extra={
                <>
                  <ImageUrlForm
                    busy={applyingArtwork}
                    onSubmit={applyArtworkFromUrl}
                  />
                  <CoverArtGenerator
                    generating={applyingArtwork}
                    onGenerate={(file) => void applyArtwork(file)}
                  />
                </>
              }
            />

            <ConfirmDialog
              isOpen={confirmPublish}
              title={t('studio:studioReleaseDetail.publishTitle')}
              description={t('studio:studioReleaseDetail.publishDescription')}
              confirmLabel={t('studio:studioReleaseDetail.publishConfirm')}
              onCancel={() => setConfirmPublish(false)}
              onConfirm={() => {
                setConfirmPublish(false);
                void publish();
              }}
            />

            <ConfirmDialog
              isOpen={confirmDelete}
              title={t('studio:studioReleaseDetail.deleteTitle')}
              description={t('studio:studioReleaseDetail.deleteDescription')}
              confirmLabel={t('studio:studioReleaseDetail.deleteConfirm')}
              destructive
              onCancel={() => setConfirmDelete(false)}
              onConfirm={() => {
                setConfirmDelete(false);
                void removeRelease();
              }}
            />

            <ConfirmDialog
              isOpen={pendingArtworkDelete}
              title={t('studio:studioReleaseDetail.removeArtworkTitle')}
              description={t(
                'studio:studioReleaseDetail.removeArtworkDescription',
              )}
              confirmLabel={t(
                'studio:studioReleaseDetail.removeArtworkConfirm',
              )}
              destructive
              onCancel={() => setPendingArtworkDelete(false)}
              onConfirm={() => {
                setPendingArtworkDelete(false);
                void removeArtwork();
              }}
            />

            <Tabs
              listClassName="border-border border-b pb-3"
              panelClassName="flex flex-col gap-6 pt-2"
              selectedIndex={Math.max(0, selectedIndex)}
              onChange={(index) => {
                const next = RELEASE_DETAIL_TABS[index];
                if (next) {
                  setTab(next);
                }
              }}
              items={[
                {
                  id: 'overview',
                  label: t('studio:studioReleaseDetail.tabOverview'),
                  icon: <LayoutDashboardIcon size={14} />,
                  content: (
                    <div className="flex flex-col gap-6">
                      {
                        <>
                          <StudioPanel
                            title={t('studio:studioReleaseDetail.detailsTitle')}
                          >
                            {detailsExpanded ? (
                              <Textarea
                                label={t(
                                  'studio:studioReleaseDetail.descriptionLabel',
                                )}
                                tone="secondary"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={Math.min(
                                  12,
                                  Math.max(3, descriptionLines.length + 1),
                                )}
                              />
                            ) : descriptionLines.length === 0 ? (
                              <p className="text-foreground-secondary text-sm">
                                {t('studio:studioReleaseDetail.noDescription')}
                              </p>
                            ) : descriptionLines.length === 1 ? (
                              <p className="text-foreground-secondary text-sm whitespace-pre-wrap">
                                {descriptionLines[0]}
                              </p>
                            ) : (
                              <ul className="text-foreground-secondary flex list-none flex-col gap-1.5 text-sm">
                                {descriptionLines.map((line) => (
                                  <li key={line}>{line}</li>
                                ))}
                              </ul>
                            )}
                          </StudioPanel>

                          {release.tracks && release.tracks.length > 0 && (
                            <StudioPanel
                              title={t(
                                'studio:studioReleaseDetail.tracksTitle',
                              )}
                            >
                              <div className="min-h-[200px]">
                                <ReleaseTracksTable
                                  releaseId={release.id}
                                  releaseTracks={release.tracks}
                                  rows={releaseTracks}
                                  buildPlayable={buildPlayable}
                                />
                              </div>
                            </StudioPanel>
                          )}

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="secondary"
                              disabled={
                                publishing || release.state === 'PUBLISHED'
                              }
                              onClick={() => setConfirmPublish(true)}
                            >
                              <EyeIcon
                                size={14}
                                aria-hidden
                                className="mr-1.5"
                              />
                              {release.state === 'PUBLISHED'
                                ? t('studio:studioReleaseDetail.published')
                                : t('studio:studioReleaseDetail.publish')}
                            </Button>
                          </div>
                          {release.state === 'PUBLISHED' ? (
                            <MusicBrainzRegisterPrompt
                              title={release.title}
                              artistName={user?.displayName ?? ''}
                              releaseDate={release.releaseDate}
                              barcode={release.upc}
                              tracks={release.tracks}
                            />
                          ) : null}
                        </>
                      }
                      {
                        <StudioPanel
                          title={t('studio:studioReleaseDetail.creditsTitle')}
                          description={t(
                            'studio:studioReleaseDetail.creditsDescription',
                          )}
                        >
                          {release.tracks && release.tracks.length > 0 ? (
                            <ReleaseTrackCreditsPanel
                              releaseId={id}
                              tracks={release.tracks}
                              onTrackCreditsSaved={(trackId, credits) =>
                                setRelease((current) =>
                                  current
                                    ? {
                                        ...current,
                                        tracks: current.tracks?.map((t) =>
                                          t.id === trackId
                                            ? { ...t, credits }
                                            : t,
                                        ),
                                      }
                                    : current,
                                )
                              }
                            />
                          ) : (
                            <PageEmpty
                              title={t(
                                'studio:studioReleaseDetail.noTracksTitle',
                              )}
                              description={t(
                                'studio:studioReleaseDetail.noTracksDescription',
                              )}
                              action={
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => setTab('links')}
                                >
                                  <ListPlusIcon size={16} aria-hidden />
                                  {t('studio:emptyActions.addTracks')}
                                </Button>
                              }
                            />
                          )}
                        </StudioPanel>
                      }
                    </div>
                  ),
                },
                {
                  id: 'links',
                  label: t('studio:studioReleaseDetail.tabLinks'),
                  icon: <Link2Icon size={14} />,
                  content: (
                    <div className="flex flex-col gap-6">
                      {
                        <div className="flex flex-col gap-4">
                          <ReleaseSmartLinkStats releaseId={release.id} />
                          <ReleaseSmartLinksPanel
                            release={release}
                            sounds={Object.values(soundsById)}
                            onTargetsSaved={(targets) =>
                              setRelease((current) =>
                                current
                                  ? { ...current, smartLinkTargets: targets }
                                  : current,
                              )
                            }
                            onReleaseChange={setRelease}
                          />
                          <ReleasePoweredByFooterToggle
                            release={release}
                            onChange={(showPoweredByFooter) =>
                              setRelease((current) =>
                                current
                                  ? { ...current, showPoweredByFooter }
                                  : current,
                              )
                            }
                          />
                        </div>
                      }
                      {
                        <StudioPanel
                          title={t('studio:studioReleaseDetail.exportTitle')}
                          description={t(
                            'studio:studioReleaseDetail.exportDescription',
                          )}
                        >
                          <MusicBrainzSubmissionAssistant
                            mode="release"
                            title={release.title}
                            artistName={user?.displayName ?? ''}
                            releaseDate={release.releaseDate}
                            barcode={release.upc}
                            tracks={release.tracks}
                          />
                        </StudioPanel>
                      }
                    </div>
                  ),
                },
                {
                  id: 'stats',
                  label: t('studio:studioReleaseDetail.tabStats'),
                  icon: <BarChart3Icon size={14} />,
                  content: (
                    <ReleaseStatsPanel
                      releaseId={release.id}
                      tracks={release.tracks ?? []}
                    />
                  ),
                },
                {
                  id: 'advanced',
                  label: t('studio:studioReleaseDetail.tabAdvanced'),
                  icon: <LayersIcon size={14} />,
                  content: (
                    <div className="flex flex-col gap-6">
                      {
                        <ReleaseTrackVersionsPanel
                          releaseId={id}
                          tracks={release.tracks ?? []}
                        />
                      }
                      {
                        <ReleaseTrackStemsPanel
                          releaseId={id}
                          tracks={release.tracks ?? []}
                          onTrackStemsSaved={(trackId, stems) =>
                            setRelease((current) =>
                              current
                                ? {
                                    ...current,
                                    tracks: current.tracks?.map((track) =>
                                      track.id === trackId
                                        ? { ...track, stems }
                                        : track,
                                    ),
                                  }
                                : current,
                            )
                          }
                        />
                      }
                      <ReleaseFingerprintPanel
                        releaseId={id}
                        tracks={release.tracks ?? []}
                        onUploadAudio={openTrackNeedingAudio}
                        onTrackFingerprintUpdated={updateTrackFingerprint}
                      />
                    </div>
                  ),
                },
              ]}
            />
          </>
        )}
      </div>
    </StudioGate>
  );
}
