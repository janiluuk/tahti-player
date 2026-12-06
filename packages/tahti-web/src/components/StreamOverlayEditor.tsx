import { ImageIcon, RotateCcwIcon, UploadCloudIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ColorField,
  Dialog,
  FilePicker,
  InlineError,
  Input,
  MediaArtwork,
  SaveButton,
  Select,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  fetchBroadcastPreflight,
  fetchStreamOverlay,
  patchStreamOverlay,
} from '../api/broadcast';
import {
  STORED_VISUAL_PRESET_LABELS,
  STORED_VISUAL_PRESETS,
  type StoredVisualPreset,
} from '../api/channel-design/presets';
import { fetchChannel } from '../api/client';
import { fetchMeProfile } from '../api/studio-extras';
import { uploadUserMediaFile } from '../api/user-media';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../lib/imageUploadContentType';
import { webT } from '../lib/webT';
import { useAuthStore } from '../stores/authStore';
import { BackdropUploadButton } from './BackdropUploadButton';
import { HelpLayer } from './HelpLayer';
import { ImageSlotDeleteBadge } from './imageSlot/ImageSlotDeleteBadge';
import { ImageSlotPreviewDialog } from './imageSlot/ImageSlotPreviewDialog';
import { useImageCrop } from './imageSlot/useImageCrop';
import { useImageSlotChrome } from './imageSlot/useImageSlotChrome';
import { PageError, PageLoading } from './PageStates';

const VISUAL_PRESET_OPTIONS = STORED_VISUAL_PRESETS.map((id) => ({
  id,
  label: STORED_VISUAL_PRESET_LABELS[id],
}));

/** The composited 1280×720 video frame's text placement (see
 * buildRtmpMirrorOutput in the sibling orchestrator) — title near the
 * bottom in white, subtitle just below it, smaller and lighter. Mirrored
 * here as a CSS overlay so the preview matches the real render. */
function OverlayTextPreview({
  title,
  subtitle,
  color,
  scrimEnabled,
}: {
  title: string;
  subtitle: string;
  color: string | null;
  scrimEnabled: boolean;
}) {
  return (
    <div
      className={
        'pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 px-3 pt-8 pb-2 ' +
        (scrimEnabled
          ? 'bg-black/50'
          : 'bg-gradient-to-t from-black/80 via-black/40 to-transparent')
      }
    >
      {title ? (
        <p
          className="truncate text-sm leading-tight font-bold text-white"
          style={color ? { color } : undefined}
        >
          {title}
        </p>
      ) : null}
      {subtitle ? (
        <p
          className="truncate text-xs leading-tight text-slate-300"
          style={color ? { color } : undefined}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/** RTMP mirrors carry no title metadata, so every multistream push bakes in
 * a static video frame built from this title/subtitle/cover — shared across
 * every RTMP target on the channel, not per-destination. Used both from the
 * Go Live stream manager (StreamManagerPanel) and from Manage → Multicast →
 * Overlay, so it owns its own fetch/save rather than taking props for it. */
export function StreamOverlayEditor({ onSaved }: { onSaved?: () => void }) {
  const { t } = useTranslation('web');
  const channelSlug = useAuthStore((s) => s.user?.channel?.slug);
  const [overlay, setOverlay] = useState({
    streamOverlayTitle: '',
    streamOverlaySubtitle: '',
    streamOverlayShowTitle: false,
    streamOverlayTextColor: '',
    streamOverlayScrimEnabled: false,
    streamOverlayCoverUrl: '',
    streamOverlayBackdropUrl: '',
    streamOverlayVisualPreset: 'MINIMAL' as StoredVisualPreset,
  });
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [coverUploadOpen, setCoverUploadOpen] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const { cropImage, cropDialog } = useImageCrop();
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  // Same nowPlaying.artworkUrl field StreamManagerPanel.tsx already reads
  // off fetchChannel — null whenever the channel isn't currently playing
  // anything, in which case the avatar below is the honest fallback.
  const [nowPlayingArtworkUrl, setNowPlayingArtworkUrl] = useState<
    string | null
  >(null);
  const coverChrome = useImageSlotChrome({
    onClear: () =>
      setOverlay((current) => ({ ...current, streamOverlayCoverUrl: '' })),
  });

  useEffect(() => {
    void Promise.all([
      fetchStreamOverlay(),
      fetchBroadcastPreflight(),
      fetchMeProfile(),
      channelSlug ? fetchChannel(channelSlug) : null,
    ]).then(
      ([overlayResult, preflightResult, profileResult, channelResult]) => {
        setLoaded(true);
        if (overlayResult.meta.source === 'api' && overlayResult.meta.reason) {
          setLoadError(overlayResult.meta.reason);
          return;
        }
        setLoadError(null);
        const preflight = preflightResult.data;
        setOverlay({
          streamOverlayTitle:
            overlayResult.data.streamOverlayTitle || preflight?.title || '',
          streamOverlaySubtitle:
            overlayResult.data.streamOverlaySubtitle ||
            preflight?.tagline ||
            '',
          streamOverlayShowTitle: overlayResult.data.streamOverlayShowTitle,
          streamOverlayTextColor:
            overlayResult.data.streamOverlayTextColor ?? '',
          streamOverlayScrimEnabled:
            overlayResult.data.streamOverlayScrimEnabled,
          streamOverlayCoverUrl: overlayResult.data.streamOverlayCoverUrl ?? '',
          streamOverlayBackdropUrl:
            overlayResult.data.streamOverlayBackdropUrl ?? '',
          streamOverlayVisualPreset:
            overlayResult.data.streamOverlayVisualPreset ?? 'MINIMAL',
        });
        setAvatarUrl(profileResult.data.avatarUrl ?? null);
        setNowPlayingArtworkUrl(
          channelResult?.data.nowPlaying?.artworkUrl ?? null,
        );
      },
    );
  }, [channelSlug, attempt]);

  const save = () => {
    setSaving(true);
    setError(null);
    void patchStreamOverlay({
      streamOverlayTitle: overlay.streamOverlayTitle.trim(),
      streamOverlaySubtitle: overlay.streamOverlaySubtitle.trim(),
      streamOverlayShowTitle: overlay.streamOverlayShowTitle,
      streamOverlayTextColor: overlay.streamOverlayTextColor.trim(),
      streamOverlayScrimEnabled: overlay.streamOverlayScrimEnabled,
      streamOverlayCoverUrl: overlay.streamOverlayCoverUrl.trim(),
      streamOverlayBackdropUrl: overlay.streamOverlayBackdropUrl.trim(),
      streamOverlayVisualPreset: overlay.streamOverlayVisualPreset,
    }).then((result) => {
      setSaving(false);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(t('toasts.overlaySaved'));
      onSaved?.();
    });
  };

  const uploadCover = async (files: readonly File[]) => {
    const picked = files[0];
    if (!picked) {
      return;
    }
    const file = await cropImage(picked, 'wide');
    if (!file) {
      return;
    }
    setCoverUploading(true);
    setError(null);
    const result = await uploadUserMediaFile(file);
    setCoverUploading(false);
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }
    setOverlay((current) => ({
      ...current,
      streamOverlayCoverUrl: result.data.url,
    }));
    toast.success(t('toasts.overlayCoverUpdated'));
    setCoverUploadOpen(false);
  };

  const showText = overlay.streamOverlayShowTitle;
  const hasOverlayText =
    overlay.streamOverlayTitle.trim() || overlay.streamOverlaySubtitle.trim();

  if (!loaded) {
    return <PageLoading label={t('loading.loadingOverlay')} />;
  }

  if (loadError) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadYourStreamOverlay')}
        description={loadError}
        onRetry={() => {
          setLoaded(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <HelpLayer title={t('streamOverlay.howTheStreamOverlayWorks')}>
        <p>{t('streamOverlay.rtmpHasNoBuiltIn')}</p>
      </HelpLayer>
      {error && <InlineError>{error}</InlineError>}

      <div className="group relative aspect-video w-full max-w-xs">
        <Button
          variant="plain"
          size="flexible"
          type="button"
          onClick={() =>
            !coverUploading &&
            (overlay.streamOverlayCoverUrl
              ? coverChrome.openPreview()
              : setCoverUploadOpen(true))
          }
          disabled={coverUploading}
          aria-label={
            overlay.streamOverlayCoverUrl
              ? t('streamOverlayEditorStates.previewOverlayCover')
              : t('streamOverlayEditorStates.changeOverlayCover')
          }
          title={
            overlay.streamOverlayCoverUrl
              ? t('streamOverlayEditorStates.previewOverlayCover')
              : t('streamOverlayEditorStates.changeOverlayCover')
          }
          className="border-border bg-background-secondary relative flex size-full items-center justify-center overflow-hidden rounded-xl border whitespace-normal active:scale-100"
        >
          {overlay.streamOverlayCoverUrl ? (
            <MediaArtwork
              src={overlay.streamOverlayCoverUrl}
              alt=""
              imageReveal={false}
            />
          ) : nowPlayingArtworkUrl ? (
            <MediaArtwork
              src={nowPlayingArtworkUrl}
              alt=""
              imageReveal={false}
              className="opacity-60"
            />
          ) : avatarUrl ? (
            <MediaArtwork
              src={avatarUrl}
              alt=""
              imageReveal={false}
              className="opacity-60"
            />
          ) : (
            <ImageIcon
              size={28}
              aria-hidden
              className="text-foreground-secondary"
            />
          )}
          {overlay.streamOverlayCoverUrl ? null : (
            <div className="bg-background/80 text-foreground pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
              <UploadCloudIcon size={22} aria-hidden />
            </div>
          )}
          {showText && hasOverlayText ? (
            <OverlayTextPreview
              title={overlay.streamOverlayTitle}
              subtitle={overlay.streamOverlaySubtitle}
              color={overlay.streamOverlayTextColor || null}
              scrimEnabled={overlay.streamOverlayScrimEnabled}
            />
          ) : null}
        </Button>
        {overlay.streamOverlayCoverUrl ? (
          <ImageSlotDeleteBadge
            label={webT()('jsxText30k.overlayCover')}
            onClick={coverChrome.requestDelete}
          />
        ) : null}
      </div>

      <ImageSlotPreviewDialog
        isOpen={coverChrome.previewOpen}
        onClose={coverChrome.closePreview}
        label={t('streamOverlay.overlayCover')}
        src={overlay.streamOverlayCoverUrl}
        onChangeClick={() => {
          coverChrome.closePreview();
          setCoverUploadOpen(true);
        }}
        confirmOpen={coverChrome.confirmOpen}
        clearing={coverChrome.clearing}
        onRequestDelete={coverChrome.requestDelete}
        onCancelDelete={coverChrome.cancelDelete}
        onConfirmDelete={coverChrome.confirmDelete}
      />

      <Dialog.Root
        isOpen={coverUploadOpen}
        onClose={() => {
          if (!coverUploading) {
            setCoverUploadOpen(false);
          }
        }}
        className="max-w-md"
      >
        <Dialog.Title>{t('streamOverlay.overlayCover')}</Dialog.Title>
        <Dialog.Description>
          {t('streamOverlay.wideJpegPngOrWebp')}
        </Dialog.Description>
        <div className="mt-4">
          <FilePicker
            labels={{
              title: t('streamOverlayEditor.overlayCoverImage'),
              description: t('streamOverlayEditor.jpegPngOrWebp'),
              browse: coverUploading
                ? t('streamOverlayEditorStates.uploading')
                : t('streamOverlayEditorStates.chooseImage'),
            }}
            accept={IMAGE_UPLOAD_ACCEPT_ATTR}
            selectedFiles={[]}
            disabled={coverUploading}
            onFiles={(files) => void uploadCover(files)}
          />
        </div>
        {cropDialog}
      </Dialog.Root>

      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium">
          {t('streamOverlay.overlayBackdrop')}
        </p>
        <BackdropUploadButton
          label={t('streamOverlay.overlayBackdrop')}
          value={overlay.streamOverlayBackdropUrl}
          onChange={(url) =>
            setOverlay((current) => ({
              ...current,
              streamOverlayBackdropUrl: url,
            }))
          }
          className="max-w-xs"
        />
      </div>

      <Select
        label={t('streamOverlay.overlayVisualizer')}
        value={overlay.streamOverlayVisualPreset}
        onValueChange={(value) =>
          setOverlay((current) => ({
            ...current,
            streamOverlayVisualPreset: value as StoredVisualPreset,
          }))
        }
        options={VISUAL_PRESET_OPTIONS}
      />

      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">
            {t('streamOverlay.showOverlayTitle')}
          </p>
          <p className="text-foreground-secondary text-xs">
            {t('streamOverlay.bakeATitleAndSubtitle')}
          </p>
        </div>
        <Toggle
          label={t('streamOverlay.showOverlayTitle')}
          checked={overlay.streamOverlayShowTitle}
          onChange={(checked) =>
            setOverlay((current) => ({
              ...current,
              streamOverlayShowTitle: checked,
            }))
          }
        />
      </div>

      {overlay.streamOverlayShowTitle ? (
        <>
          <Input
            autoComplete="off"
            label={t('streamOverlay.overlayTitle')}
            placeholder={t('streamOverlay.yourDisplayName')}
            maxLength={80}
            value={overlay.streamOverlayTitle}
            onChange={(event) =>
              setOverlay((current) => ({
                ...current,
                streamOverlayTitle: event.target.value,
              }))
            }
          />
          <Input
            label={t('streamOverlay.overlaySubtitle')}
            placeholder={t('streamOverlay.schedulePlaceholder')}
            maxLength={120}
            value={overlay.streamOverlaySubtitle}
            onChange={(event) =>
              setOverlay((current) => ({
                ...current,
                streamOverlaySubtitle: event.target.value,
              }))
            }
          />
          <ColorField
            label={t('streamOverlay.overlayTextColor')}
            value={overlay.streamOverlayTextColor || '#ffffff'}
            detail={
              overlay.streamOverlayTextColor || 'Default (white / light gray)'
            }
            onChange={(next) =>
              setOverlay((current) => ({
                ...current,
                streamOverlayTextColor: next,
              }))
            }
            actions={
              overlay.streamOverlayTextColor ? (
                <Tooltip
                  content={t('streamOverlay.resetToDefaultColors')}
                  side="top"
                >
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="secondary"
                    aria-label={t('streamOverlay.resetToDefaultColors')}
                    onClick={() =>
                      setOverlay((current) => ({
                        ...current,
                        streamOverlayTextColor: '',
                      }))
                    }
                  >
                    <RotateCcwIcon size={14} aria-hidden />
                  </Button>
                </Tooltip>
              ) : null
            }
          />
          <div className="border-border bg-background-secondary/40 flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {t('streamOverlay.darkenBehindText')}
              </span>
              <span className="text-foreground-secondary block text-xs">
                {t('streamOverlay.addsASemiTransparentScrim')}
              </span>
            </span>
            <Toggle
              label={t('streamOverlay.darkenBehindText')}
              checked={overlay.streamOverlayScrimEnabled}
              onChange={(checked) =>
                setOverlay((current) => ({
                  ...current,
                  streamOverlayScrimEnabled: checked,
                }))
              }
            />
          </div>
        </>
      ) : null}

      <SaveButton
        disabled={coverUploading}
        saving={saving}
        label={t('streamOverlay.saveOverlay')}
        onClick={save}
        className="self-start"
      />
    </div>
  );
}
