import { Link } from '@tanstack/react-router';
import { DownloadIcon, PlayIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ExternalLink, Tooltip } from '@tahti-player/ui';

import { fetchEditorSource, fetchStudioSound } from '../../../api/studio';
import type { StudioRelease, StudioSound } from '../../../api/studio-types';
import { downloadStudioReleaseTrack } from '../../../api/studio/release-track-download';
import { EmbedTrackRow } from '../../../components/EmbedTrackRow';
import { SourceServiceIcon } from '../../../components/SourceServiceIcon';
import { usePlayerStore } from '../../../stores/playerStore';

/** Per-row play/editor/Bandcamp affordance used by the Smart Links tab's
 * own reorderable tracklist (untouched by the Overview TrackTable swap). */
export function ReleaseTrackRow({
  track,
  releaseId,
  shopUrl,
  isPlaying = false,
  sound,
}: {
  track: NonNullable<StudioRelease['tracks']>[number];
  /** Set to offer a download of the track's own file. */
  releaseId?: string;
  shopUrl?: string;
  isPlaying?: boolean;
  /** The already-loaded library sound, so the row needn't fetch it again. */
  sound?: StudioSound;
}) {
  const play = usePlayerStore((state) => state.play);
  const { t } = useTranslation(['web', 'studio']);
  const [downloading, setDownloading] = useState(false);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [embed, setEmbed] = useState<{
    provider: 'HEARTHIS' | 'MIXCLOUD' | 'SPOTIFY' | 'BANDCAMP' | 'MIKSERI';
    uri: string;
  } | null>(null);

  useEffect(() => {
    if (!track.soundId) {
      return;
    }
    const soundId = track.soundId;
    let cancelled = false;
    setEmbed(null);
    setSourceUrl(null);
    void (async () => {
      try {
        const loaded = sound ?? (await fetchStudioSound(soundId)).data;
        if (cancelled) {
          return;
        }
        if (loaded.embedProvider && loaded.embedUri) {
          setEmbed({
            provider: loaded.embedProvider,
            uri: loaded.embedUri,
          });
          return;
        }
        const source = await fetchEditorSource(soundId);
        if (!cancelled) {
          setSourceUrl(source.data.url);
        }
      } catch {
        // No preview for this row; the title and editor link still render.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [track.soundId, sound]);

  if (embed) {
    return (
      <EmbedTrackRow
        title={track.title}
        provider={embed.provider}
        embedUri={embed.uri}
        className={isPlaying ? 'border-primary bg-primary/10' : ''}
      />
    );
  }

  return (
    <li
      className={`flex flex-wrap items-center gap-2 rounded-md border px-2 py-1.5 transition-colors ${isPlaying ? 'border-primary bg-primary/10 text-primary-strong' : 'border-transparent'}`}
      aria-current={isPlaying ? 'true' : undefined}
    >
      <span className="min-w-0 flex-1 truncate">{track.title}</span>
      {sourceUrl ? (
        <Tooltip
          content={t('studio:releaseTrackRowLabels.playTitle', {
            title: track.title,
          })}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={t('studio:releaseTrackRowLabels.playTitle', {
              title: track.title,
            })}
            onClick={() =>
              play({
                id: `sound:${track.soundId}`,
                kind: 'sound',
                title: track.title,
                artist: 'You',
                streamUrl: sourceUrl,
                protocol: sourceUrl.includes('.m3u8') ? 'hls' : 'https',
              })
            }
          >
            <PlayIcon size={15} aria-hidden />
          </Button>
        </Tooltip>
      ) : null}
      {releaseId && track.status === 'READY' ? (
        <Tooltip
          content={t('actions.downloadItem', { title: track.title })}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={t('actions.downloadItem', { title: track.title })}
            disabled={downloading}
            onClick={() => {
              setDownloading(true);
              void downloadStudioReleaseTrack(releaseId, track.id).then(
                (result) => {
                  setDownloading(false);
                  if (result.ok) {
                    window.location.assign(result.url);
                  } else {
                    toast.error(result.error);
                  }
                },
              );
            }}
          >
            <DownloadIcon size={15} aria-hidden />
          </Button>
        </Tooltip>
      ) : null}
      {track.soundId ? (
        <Link
          to="/studio/sounds/$id/editor"
          params={{ id: track.soundId }}
          className="text-primary-strong text-xs underline"
        >
          editor
        </Link>
      ) : null}
      {shopUrl ? (
        <Tooltip
          content={t('studio:releaseTrackRowText.openOnBandcamp')}
          side="top"
        >
          <ExternalLink
            href={shopUrl}
            className="border-border size-7 justify-center overflow-hidden rounded border no-underline"
            aria-label={t('studio:releaseTrackRowLabels.openTitleOnBandcamp', {
              title: track.title,
            })}
          >
            <SourceServiceIcon id="bandcamp" size="detail" />
          </ExternalLink>
        </Tooltip>
      ) : null}
    </li>
  );
}
