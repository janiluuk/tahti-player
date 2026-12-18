import { fetchPublicSoundDownload } from '../api/public-sound-download';
import { fetchDownloadGates } from '../api/sound-download-gates';
import {
  audioFormatOf,
  conversionFileName,
  type ConversionTarget,
} from './audioConversion';
import type { AudioTrackTags } from './audioTags';
import {
  ConversionError,
  decodeAudio,
  encodeBuffer,
  saveBlob,
} from './browserAudioEncode';

export type WebConversionSource =
  | { kind: 'ready'; url: string; format: string | null }
  | { kind: 'gated' }
  | { kind: 'failed'; error: string };

export async function loadWebConversionSource(
  channelSlug: string,
  soundId: string,
): Promise<WebConversionSource> {
  const gates = await fetchDownloadGates(channelSlug, soundId);
  if (gates && !gates.canDownload) {
    return { kind: 'gated' };
  }
  const result = await fetchPublicSoundDownload(channelSlug, soundId);
  if (!result.ok) {
    return { kind: 'failed', error: result.error };
  }
  return {
    kind: 'ready',
    url: result.url,
    format: audioFormatOf(result.filename ?? null),
  };
}

export async function convertWebTrack(
  url: string,
  target: ConversionTarget,
  title: string,
  tags?: AudioTrackTags,
): Promise<string> {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) {
    throw new ConversionError('download');
  }
  const buffer = await decodeAudio(await response.arrayBuffer());
  const blob = await encodeBuffer(buffer, target, tags ?? { title });
  const fileName = conversionFileName(title, target);
  saveBlob(blob, fileName);
  return fileName;
}
