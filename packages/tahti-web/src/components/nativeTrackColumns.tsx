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
import { libraryT } from '../lib/webT';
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

const bpmSourceHint = () => libraryT()('library:nativeColumns.bpmSourceHint');

export const NATIVE_TRACK_COLUMNS: CatalogColumn<NativeLibraryTrack>[] = [
  {
    id: 'title',
    get header() {
      return libraryT()('library:nativeColumns.title');
    },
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
              content={libraryT()(
                'library:nativeTrackColumnsText.originalFileIsMissing',
              )}
              side="top"
              wrapperClassName="ml-2 inline-flex"
            >
              <span
                className="text-accent-red-strong text-xs"
                aria-description={libraryT()(
                  'library:nativeTrackColumnsText.originalFileIsMissing',
                )}
              >
                {libraryT()('library:nativeTrackColumnsText.missing')}
              </span>
            </Tooltip>
          ) : null}
        </span>
      </span>
    ),
  },
  {
    id: 'artist',
    get header() {
      return libraryT()('library:nativeColumns.artist');
    },
    width: 180,
    sortable: true,
    render: (track) => track.artist || 'Unknown artist',
  },
  {
    id: 'album',
    get header() {
      return libraryT()('library:nativeColumns.album');
    },
    width: 180,
    sortable: true,
    render: (track) => dash(track.album),
  },
  {
    id: 'albumArtist',
    get header() {
      return libraryT()('library:nativeColumns.albumArtist');
    },
    width: 160,
    hiddenByDefault: true,
    render: (track) => dash(track.albumArtist),
  },
  {
    id: 'year',
    get header() {
      return libraryT()('library:nativeColumns.year');
    },
    width: 70,
    sortable: true,
    align: 'right',
    render: (track) => dash(track.year),
  },
  {
    id: 'genre',
    get header() {
      return libraryT()('library:nativeColumns.genre');
    },
    width: 130,
    sortable: true,
    render: (track) => dash(track.genre),
  },
  {
    id: 'composer',
    get header() {
      return libraryT()('library:nativeColumns.composer');
    },
    width: 150,
    sortable: true,
    hiddenByDefault: true,
    render: (track) => dash(track.composer),
  },
  {
    id: 'trackNo',
    get header() {
      return libraryT()('library:nativeColumns.trackNo');
    },
    width: 80,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => dash(track.trackNo),
  },
  {
    id: 'duration',
    get header() {
      return libraryT()('library:nativeColumns.time');
    },
    width: 80,
    sortable: true,
    align: 'right',
    render: (track) => (track.duration ? formatDuration(track.duration) : '—'),
  },
  {
    id: 'format',
    get header() {
      return libraryT()('library:nativeColumns.format');
    },
    width: 80,
    sortable: true,
    render: (track) => track.format.toUpperCase(),
  },
  {
    id: 'bitrate',
    get header() {
      return libraryT()('library:nativeColumns.bitrate');
    },
    width: 100,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => (track.bitrateKbps ? `${track.bitrateKbps} kbps` : '—'),
  },
  {
    id: 'size',
    get header() {
      return libraryT()('library:nativeColumns.size');
    },
    width: 90,
    sortable: true,
    align: 'right',
    render: (track) => formatLibrarySize(track.sizeBytes),
  },
  {
    id: 'rating',
    get header() {
      return libraryT()('library:nativeColumns.rating');
    },
    width: 100,
    sortable: true,
    render: (track) =>
      track.rating > 0 ? (
        <Tooltip
          content={libraryT()('starRating30j.label', {
            stars: track.rating,
            max: 5,
          })}
          side="top"
          wrapperClassName="inline-flex"
        >
          <span
            role="img"
            aria-label={libraryT()('starRating30j.label', {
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
    get header() {
      return libraryT()('library:nativeColumns.label');
    },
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
    get header() {
      return libraryT()('library:nativeColumns.bpm');
    },
    width: 70,
    sortable: true,
    align: 'right',
    render: (track) =>
      track.bpm ? (
        <Tooltip
          content={bpmSourceHint()}
          side="top"
          wrapperClassName="inline-flex"
          multiline
        >
          <BpmCell value={track.bpm} hint={bpmSourceHint()} />
        </Tooltip>
      ) : (
        '—'
      ),
  },
  {
    id: 'key',
    get header() {
      return libraryT()('library:nativeColumns.key');
    },
    width: 70,
    sortable: true,
    render: (track) => <KeyCell value={track.musicalKey} />,
  },
  {
    id: 'loudness',
    get header() {
      return libraryT()('library:nativeColumns.loudness');
    },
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
    get header() {
      return libraryT()('library:nativeColumns.energy');
    },
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => dash(track.energy),
  },
  {
    id: 'plays',
    get header() {
      return libraryT()('library:nativeColumns.plays');
    },
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => track.playCount || '—',
  },
  {
    id: 'skips',
    get header() {
      return libraryT()('library:nativeColumns.skips');
    },
    width: 70,
    sortable: true,
    align: 'right',
    hiddenByDefault: true,
    render: (track) => track.skipCount || '—',
  },
  {
    id: 'lastPlayed',
    get header() {
      return libraryT()('library:nativeColumns.lastPlayed');
    },
    width: 120,
    sortable: true,
    hiddenByDefault: true,
    render: (track) => dash(track.lastPlayedAt?.slice(0, 10)),
  },
  {
    id: 'added',
    get header() {
      return libraryT()('library:nativeColumns.added');
    },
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
