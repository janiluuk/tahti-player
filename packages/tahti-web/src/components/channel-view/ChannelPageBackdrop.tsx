import { useTranslation } from '@tahti-player/i18n';
import { BackdropImage } from '@tahti-player/ui';

import {
  isHeaderImageUrl,
  isValidHeaderBackdropUrl,
  resolvePublicVisualizerPreset,
  youtubeEmbedUrl,
} from '../../api/channel-design';
import type { PublicChannel } from '../../api/types';
import { hasPresetTuning } from '../../lib/channelVizPacks';
import {
  normalizeColorScheme,
  type NormalizedColorScheme,
} from '../../lib/colorScheme';
import { videoEffectFromJson } from '../../lib/videoEffects';
import { BackdropVideo } from '../BackdropVideo';
import { ChannelVisualizer } from '../ChannelVisualizer';

const CHANNEL_RADIO_VIZ_SETTINGS = { speed: 1.15, intensity: 1.8, scale: 1 };

/** Channels with their own saved visualizer tuning keep it; others get the
 * radio defaults. */
export function heroVisualizerSettingsFor(channel: PublicChannel) {
  return hasPresetTuning(channel.visualSettingsJson)
    ? undefined
    : CHANNEL_RADIO_VIZ_SETTINGS;
}

type Props = {
  channel: PublicChannel;
  pageScheme: NormalizedColorScheme;
  backgroundVisualPreset:
    Parameters<typeof resolvePublicVisualizerPreset>[0] | null;
  heroVisible: boolean;
  live: boolean;
  channelVideoMuted: boolean;
};

/** Full-bleed ambient backdrop behind the public page (view mode only):
 * the chosen background visualizer, else the header's video / image / solid
 * / gradient / visualizer when there is no hero block to show it. */
export function ChannelPageBackdrop({
  channel,
  pageScheme,
  backgroundVisualPreset,
  heroVisible,
  live,
  channelVideoMuted,
}: Props) {
  const { t } = useTranslation(['web', 'channel']);
  const showHeaderVideo =
    channel.headerStyle === 'VIDEO_LOOP' &&
    isValidHeaderBackdropUrl(channel.videoBackgroundUrl);
  const showSolidHeader = channel.headerStyle === 'SOLID';
  const headerScheme = normalizeColorScheme(channel.colorScheme);
  const headerBackground = headerScheme.bg;
  const headerAccent = headerScheme.accent;
  const headerHighlight = headerScheme.highlight;
  const headerBackdropIsImage = isHeaderImageUrl(channel.videoBackgroundUrl);
  const heroVisualizerSettings = heroVisualizerSettingsFor(channel);

  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden>
      {/* The page can be many screens tall. A viewport-sized sticky layer
          keeps the WebGL canvas or video at one screen of pixels instead of
          the full page height; it needs the page body to clip, not scroll. */}
      <div
        className="sticky top-0 h-dvh max-h-full w-full"
        data-channel-page-backdrop
      >
        {backgroundVisualPreset ? (
          <ChannelVisualizer
            className="pointer-events-none absolute inset-0 z-0 size-full opacity-25"
            preset={resolvePublicVisualizerPreset(backgroundVisualPreset)}
            colorScheme={pageScheme}
            artworkUrl={channel.user.avatarUrl}
            backdrop
          />
        ) : null}
        {!heroVisible &&
          !backgroundVisualPreset &&
          (showHeaderVideo ? (
            youtubeEmbedUrl(channel.videoBackgroundUrl, channelVideoMuted) ? (
              <iframe
                title={t(
                  'channel:channelPageBackdropText.channelVideoBackdrop',
                )}
                src={
                  youtubeEmbedUrl(
                    channel.videoBackgroundUrl,
                    channelVideoMuted,
                  ) ?? undefined
                }
                className={`pointer-events-none absolute inset-0 z-0 h-full w-full ${
                  live ? 'opacity-[0.32]' : 'opacity-[0.55]'
                }`}
                allow="autoplay; encrypted-media"
                aria-hidden="true"
              />
            ) : headerBackdropIsImage ? (
              <BackdropImage
                className={`pointer-events-none absolute inset-0 z-0 h-full w-full object-cover ${
                  live ? 'opacity-[0.32]' : 'opacity-[0.55]'
                }`}
                src={channel.videoBackgroundUrl ?? ''}
              />
            ) : (
              <BackdropVideo
                className={`pointer-events-none absolute inset-0 z-0 h-full w-full ${
                  live ? 'opacity-[0.32]' : 'opacity-[0.55]'
                }`}
                src={channel.videoBackgroundUrl ?? ''}
                muted={channelVideoMuted}
                effect={videoEffectFromJson(channel.visualSettingsJson)}
                accent={headerAccent}
              />
            )
          ) : showSolidHeader ? (
            <div
              className="pointer-events-none absolute inset-0 z-0"
              style={{ backgroundColor: headerBackground }}
              aria-hidden
            />
          ) : channel.headerStyle === 'GRADIENT' ? (
            <div
              className="pointer-events-none absolute inset-0 z-0"
              style={{
                backgroundImage: `linear-gradient(135deg, ${headerBackground}, ${headerAccent} 55%, ${headerHighlight})`,
              }}
              aria-hidden
            />
          ) : (
            <ChannelVisualizer
              className={`pointer-events-none absolute inset-0 z-0 ${
                live ? 'opacity-[0.32]' : 'opacity-[0.55]'
              }`}
              preset={resolvePublicVisualizerPreset(channel.visualPreset)}
              channelKey={channel.slug}
              colorScheme={pageScheme}
              colorSchemeJson={channel.colorSchemeJson}
              visualSettingsJson={channel.visualSettingsJson}
              settings={heroVisualizerSettings}
              artworkUrl={
                channel.nowPlaying?.artworkUrl ?? channel.user.avatarUrl
              }
              followArtworkColor={Boolean(channel.nowPlaying?.artworkUrl)}
              backdrop
            />
          ))}
      </div>
    </div>
  );
}
