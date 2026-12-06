import {
  MediaArtwork,
  Tooltip,
  type CatalogColumn,
  type CatalogSort,
} from '@tahti-player/ui';

import { formatLibrarySize } from '../lib/libraryFormat';
import {
  getNativeLibrary,
  nativeArtworkSrc,
  type NativeLibraryTrack,
  type NativeSortColumn,
  type NativeTrackSort,
} from '../lib/nativeLibrary';
import { formatDuration } from '../lib/playableToTrack';
import { TRACK_COLOR_CSS } from '../lib/trackColors';
import { webT } from '../lib/webT';
import { BpmCell } from './desktop-library/BpmCell';
import { KeyCell } from './desktop-library/KeyCell';

const dash = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

/** Column ids that double as the native sort column names. */
const SORTABLE = new Set<string>([
  'title',
  'artist',
  'album',
  'genre',
  'composer',
  'year',
  'trackNo',
  'duration',
  'format',
  'size',
  'bitrate',
  'added',
  'rating',
  'plays',
  'skips',
  'lastPlayed',
  'bpm',
  'key',
  'loudness',
  'energy',
]);

const BPM_SOURCE_HINT =
  "Your correction, else the file's tag, else an estimate";

export const NATIVE_TRACK_COLUMNS: CatalogColumn<NativeLibraryTrack>[] = [
  {
    id: 'title',
    header: 'Title',
    width: 260,
    sortable: true,
    required: true,
    render: (track) => (
      <span className="flex min-w-0 items-center gap-2" title={track.title}>
        <MediaArtwork
          src={nativeArtworkSrc(getNativeLibrary(), track)}
          alt=""
          size="sm"
          className="size-8 min-w-8 rounded-sm"
        />
        <span className="min-w-0 truncate">
          {track.title}
          {!track.available ? (
            <Tooltip
              content={webT()('nativeTrackColumnsText.originalFileIsMissing')}
              side="top"
              wrapperClassName="ml-2 inline-flex"
            >
              <span
                className="text-accent-red-strong text-xs"
                aria-description={webT()(
                  'nativeTrackColumnsText.originalFileIsMissing',
                )}
              >
                {webT()('nativeTrackColumnsText.missing')}
              </span>
            </Tooltip>
          ) : null}
        </span>
      </span>
    ),
  },
  {
    id: 'artist',
    header: 'Artist',
    width: 180,
    sortable: true,
    render: (track) => track.artist || 'Unknown artist',
  },
  {
    id: 'album',
    header: 'Album',
    width: 180,
    sortable: true,
    render: (track) => dash(track.album),
  },
  {
    id: 'albumArtist',
    header: 'Album artist',
    width: 160,
    hiddenByDefault: true,
    render: (track) => dash(track.albumArtist),
  },
  {
    id: 'year',
    header: 'Year',
    width: 70,
    sortable: true,
    align: 'right',
    render: (track) => dash(track.year),
  },
  {
    id: 'genre',
    header: 'Genre',
    width: 130,
    sortable: true,
    render: (track) => dash(track.genre),
  },
  {
    id: 'composer',
    header: 'Composer',
    width: 150,
    sortable: true,
    hiddenByDefault: true,
    render: (track) => dash(track.composer),
  },
  {
    id: 'trackNo',
    header: 'Track #',
    width: 80,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => dash(track.trackNo),
  },
  {
    id: 'duration',
    header: 'Time',
    width: 80,
    sortable: true,
    align: 'right',
    render: (track) => (track.duration ? formatDuration(track.duration) : '—'),
  },
  {
    id: 'format',
    header: 'Format',
    width: 80,
    sortable: true,
    render: (track) => track.format.toUpperCase(),
  },
  {
    id: 'bitrate',
    header: 'Bitrate',
    width: 100,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => (track.bitrateKbps ? `${track.bitrateKbps} kbps` : '—'),
  },
  {
    id: 'size',
    header: 'Size',
    width: 90,
    sortable: true,
    align: 'right',
    render: (track) => formatLibrarySize(track.sizeBytes),
  },
  {
    id: 'rating',
    header: 'Rating',
    width: 100,
    sortable: true,
    render: (track) =>
      track.rating > 0 ? (
        <Tooltip
          content={webT()('starRating30j.label', {
            stars: track.rating,
            max: 5,
          })}
          side="top"
          wrapperClassName="inline-flex"
        >
          <span
            role="img"
            aria-label={webT()('starRating30j.label', {
              stars: track.rating,
              max: 5,
            })}
          >
            {'★'.repeat(track.rating)}
            <span className="opacity-30">{'★'.repeat(5 - track.rating)}</span>
          </span>
        </Tooltip>
      ) : (
        '—'
      ),
  },
  {
    id: 'color',
    header: 'Label',
    width: 90,
    hiddenByDefault: true,
    render: (track) =>
      track.color ? (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-full"
            style={{ background: TRACK_COLOR_CSS[track.color] }}
            aria-hidden
          />
          {track.color}
        </span>
      ) : (
        '—'
      ),
  },
  {
    id: 'bpm',
    header: 'BPM',
    width: 70,
    sortable: true,
    align: 'right',
    render: (track) =>
      track.bpm ? (
        <Tooltip
          content={BPM_SOURCE_HINT}
          side="top"
          wrapperClassName="inline-flex"
          multiline
        >
          <BpmCell value={track.bpm} hint={BPM_SOURCE_HINT} />
        </Tooltip>
      ) : (
        '—'
      ),
  },
  {
    id: 'key',
    header: 'Key',
    width: 70,
    sortable: true,
    render: (track) => <KeyCell value={track.musicalKey} />,
  },
  {
    id: 'loudness',
    header: 'Loudness',
    width: 100,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) =>
      track.loudnessLufs === null
        ? '—'
        : `${track.loudnessLufs.toFixed(1)} LUFS`,
  },
  {
    id: 'energy',
    header: 'Energy',
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => dash(track.energy),
  },
  {
    id: 'plays',
    header: 'Plays',
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => track.playCount || '—',
  },
  {
    id: 'skips',
    header: 'Skips',
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => track.skipCount || '—',
  },
  {
    id: 'lastPlayed',
    header: 'Last played',
    width: 120,
    sortable: true,
    hiddenByDefault: true,
    render: (track) => dash(track.lastPlayedAt?.slice(0, 10)),
  },
  {
    id: 'added',
    header: 'Date added',
    width: 120,
    sortable: true,
    hiddenByDefault: true,
    render: (track) => dash(track.addedAt.slice(0, 10)),
  },
];

export function toNativeSort(sort: CatalogSort | null): NativeTrackSort | null {
  if (!sort || !SORTABLE.has(sort.columnId)) {
    return null;
  }
  return {
    column: sort.columnId as NativeSortColumn,
    descending: sort.descending,
  };
}
