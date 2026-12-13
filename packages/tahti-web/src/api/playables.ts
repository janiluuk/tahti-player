import { toEmbedPlaybackProvider } from '../lib/embedSrc';
import type {
  ChannelSoundItem,
  PublicChannel,
  RadioNowPlaying,
  TahtiPlayable,
} from './types';

/** Always-on station slug — matches production `TAHTI_RADIO_SLUG`. */
export const TAHTI_RADIO_SLUG = 'tahti-radio';

/** Public HLS fixture so the player works without a live Tahti stack. */
export const DEMO_HLS =
  'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.playlist.m3u8';

/** Sample progressive audio for archive / collection mocks. */
export const DEMO_MP3 =
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

export function channelToPlayable(
  channel: PublicChannel,
): TahtiPlayable | null {
  if (!channel.hlsUrl) {
    return null;
  }
  const isRadio = channel.slug === TAHTI_RADIO_SLUG;
  return {
    id: isRadio ? `radio:${channel.slug}` : `live:${channel.slug}`,
    kind: isRadio ? 'radio' : 'live',
    title: channel.nowPlaying?.title ?? `${channel.user.displayName} LIVE`,
    artist: channel.nowPlaying?.artistName ?? channel.user.displayName,
    coverUrl:
      channel.nowPlaying?.artworkUrl ?? channel.user.avatarUrl ?? undefined,
    streamUrl: channel.hlsUrl,
    protocol: 'hls',
    channelSlug: channel.slug,
    isRealLive: Boolean(channel.signalConnected),
  };
}

export function radioToPlayable(radio: RadioNowPlaying): TahtiPlayable | null {
  const ch = radio.channel;
  if (!radio.live || !ch?.hlsUrl) {
    return null;
  }
  return {
    id: `radio:${ch.slug}`,
    kind: 'radio',
    title: ch.title ?? 'Tahti Radio',
    artist: ch.displayName ?? ch.slug,
    coverUrl: ch.artworkUrl ?? undefined,
    streamUrl: ch.hlsUrl,
    protocol: 'hls',
    channelSlug: ch.slug,
    // Only returned non-null when `radio.live` is true (a real booked
    // artist relaying right now), unlike channelToPlayable's overloaded
    // channel.state.
    isRealLive: true,
  };
}

export function soundItemToPlayable(
  item: ChannelSoundItem,
  channelSlug?: string,
): TahtiPlayable | null {
  const slug = item.channelSlug ?? channelSlug;
  if (!item.audioUrl) {
    // EMBED_ONLY items (never hosted here) have no audioUrl — the provider's
    // own widget supplies the audio; every supported provider yields a
    // playable row in the unified listen surface, played through the shared
    // player bar like any other track.
    if (item.embedProvider && item.embedUri) {
      return {
        id: `sound:${item.id}`,
        kind: 'sound',
        title: item.title,
        artist: item.artistName ?? slug ?? 'Unknown',
        coverUrl: item.bannerUrl ?? undefined,
        streamUrl: '',
        protocol: 'https',
        channelSlug: slug,
        sourceProvider: toEmbedPlaybackProvider(item.embedProvider),
        durationSec: item.durationSec,
        releaseDate: item.createdAt ?? null,
        contentType: item.contentType ?? null,
        embed: {
          provider: toEmbedPlaybackProvider(item.embedProvider),
          embedUri: item.embedUri,
        },
      };
    }
    return null;
  }
  const isHls = item.audioUrl.includes('.m3u8');
  return {
    id: `sound:${item.id}`,
    kind: 'sound',
    title: item.title,
    artist: item.artistName ?? slug ?? 'Unknown',
    coverUrl: item.bannerUrl ?? undefined,
    streamUrl: item.audioUrl,
    contentType: item.contentType ?? null,
    protocol: isHls ? 'hls' : 'https',
    channelSlug: slug,
    sourceProvider: item.sourceProvider ?? 'tahti',
    durationSec: item.durationSec,
    releaseDate: item.createdAt ?? null,
    peaks: item.peaks ?? null,
  };
}
