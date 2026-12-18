import { useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, MediaArtwork } from '@tahti-player/ui';

import { conversionTargetsFor } from '../lib/audioConversion';
import { formatLibrarySize } from '../lib/libraryFormat';
import {
  nativeArtworkSrc,
  type NativeEditField,
  type NativeFieldProvenance,
  type NativeLibraryTrack,
  type TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { formatDuration } from '../lib/playableToTrack';
import { libraryT } from '../lib/webT';
import { prepareTracks } from './desktop-library/prepareTracks';
import { MixableTracksSection } from './MixableTracksSection';
import { TrackAnalysisSection } from './TrackAnalysisSection';

const blank = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === '' ? '—' : String(value);

export function inspectorRows(
  track: NativeLibraryTrack,
): Array<{ section: 'Tags' | 'File'; label: string; value: string }> {
  const tag = (label: string, value: string | number | null | undefined) => ({
    section: 'Tags' as const,
    label,
    value: blank(value),
  });
  const file = (label: string, value: string | number | null | undefined) => ({
    section: 'File' as const,
    label,
    value: blank(value),
  });
  return [
    tag('Title', track.title),
    tag('Artist', track.artist),
    tag('Album artist', track.albumArtist),
    tag('Album', track.album),
    tag('Track', track.trackNo),
    tag('Disc', track.discNo),
    tag('Year', track.year),
    tag('Genre', track.genre),
    tag('Composer', track.composer),
    tag('Comment', track.comment),
    file('Path', track.path),
    file('Format', track.format.toUpperCase()),
    file('Duration', track.duration ? formatDuration(track.duration) : null),
    file('Sample rate', track.sampleRate ? `${track.sampleRate} Hz` : null),
    file('Channels', track.channels || null),
    file(
      'Bit depth',
      track.bitsPerSample ? `${track.bitsPerSample}-bit` : null,
    ),
    file('Bitrate', track.bitrateKbps ? `${track.bitrateKbps} kbps` : null),
    file('Size', formatLibrarySize(track.sizeBytes)),
    file('Added', track.addedAt ? `${track.addedAt} UTC` : null),
    file(
      'Status',
      track.available
        ? libraryT()('library:trackInspectorText.available')
        : libraryT()('library:trackInspectorText.missingSince', {
            date:
              track.unavailableSince ??
              libraryT()('library:trackInspectorText.unknown'),
          }),
    ),
  ];
}

const ROW_FIELD: Record<string, NativeEditField> = {
  Title: 'title',
  Artist: 'artist',
  'Album artist': 'albumArtist',
  Album: 'album',
  Track: 'trackNo',
  Disc: 'discNo',
  Year: 'year',
  Genre: 'genre',
  Composer: 'composer',
  Comment: 'comment',
};

type Props = {
  /** When given, edited tags show what the file itself says. */
  library?: TahtiNativeLibrary | null;
  track: NativeLibraryTrack | null;
  onClose: () => void;
  onPlay: (track: NativeLibraryTrack) => void;
  onQueue: (track: NativeLibraryTrack) => void;
  onReveal: (track: NativeLibraryTrack) => void;
  onConvert?: (track: NativeLibraryTrack) => void;
  onLocate: (track: NativeLibraryTrack) => void;
  onRemove: (track: NativeLibraryTrack) => void;
  /** Called after analysis or a correction changed the catalog. */
  onChanged?: () => void;
};

/** Everything known about one track, with the actions that apply to it. */
export function TrackInspectorDialog({
  library,
  track,
  onClose,
  onPlay,
  onQueue,
  onReveal,
  onConvert,
  onLocate,
  onRemove,
  onChanged,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const rows = track ? inspectorRows(track) : [];
  const [provenance, setProvenance] = useState<NativeFieldProvenance[]>([]);
  const trackId = track?.id;
  useEffect(() => {
    setProvenance([]);
    if (!trackId || !library) {
      return;
    }
    let cancelled = false;
    library.catalog
      .provenance(trackId)
      .then((value) => !cancelled && setProvenance(value))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [trackId, library]);
  const edited = new Map(
    provenance.filter((item) => item.edited).map((item) => [item.field, item]),
  );
  const sections = ['Tags', 'File'] as const;
  return (
    <Dialog.Root isOpen={track !== null} onClose={onClose}>
      <Dialog.Title>
        {track?.title ?? i18n.t('web:batch57.trackDetails')}
      </Dialog.Title>
      <Dialog.Description>
        {track?.artist || 'Unknown artist'}
      </Dialog.Description>
      <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto py-2">
        {track ? (
          <MediaArtwork
            src={nativeArtworkSrc(library, track)}
            alt={t('library:trackInspectorText.coverOf', {
              name: track.album || track.title,
            })}
            size="lg"
            className="shrink-0 rounded-md"
          />
        ) : null}
        {sections.map((section) => (
          <section key={section}>
            <h3 className="mb-1 text-sm font-semibold">
              {t(`library:trackInspectorRows.${section}`)}
            </h3>
            <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1 text-sm">
              {rows
                .filter((row) => row.section === section)
                .map((row) => (
                  <div key={row.label} className="contents">
                    <dt className="text-foreground-secondary">
                      {t(`library:trackInspectorRows.${row.label}`, {
                        defaultValue: row.label,
                      })}
                    </dt>
                    <dd className="min-w-0 break-words">
                      {row.value}
                      {row.section === 'Tags' && ROW_FIELD[row.label]
                        ? (() => {
                            const item = edited.get(ROW_FIELD[row.label]!);
                            return item ? (
                              <span className="text-foreground-secondary ml-2 text-xs">
                                {t(
                                  'library:trackInspectorText.editedFileSays',
                                  {
                                    value:
                                      item.fileValue ||
                                      t('library:trackInspectorText.empty'),
                                  },
                                )}
                              </span>
                            ) : null;
                          })()
                        : null}
                    </dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
        {track && library ? (
          <TrackAnalysisSection
            library={library}
            track={track}
            onChanged={onChanged}
            onPlay={onPlay}
          />
        ) : null}
        {track && library && track.available ? (
          <MixableTracksSection
            library={library}
            track={track}
            onPlay={onPlay}
            onQueue={onQueue}
          />
        ) : null}
      </div>
      {track ? (
        <Dialog.Actions>
          {track.available ? (
            <>
              <Button variant="secondary" onClick={() => onPlay(track)}>
                {t('library:trackInspector.play')}
              </Button>
              <Button variant="text" onClick={() => onQueue(track)}>
                {t('library:trackInspector.addToQueue')}
              </Button>
              <Button
                variant="text"
                onClick={() => void prepareTracks([track.id])}
              >
                {t('library:trackInspector.addToPrepare')}
              </Button>
              <Button variant="text" onClick={() => onReveal(track)}>
                {t('library:trackInspector.revealInFolder')}
              </Button>
              {onConvert && conversionTargetsFor(track.format).length > 0 ? (
                <Button variant="text" onClick={() => onConvert(track)}>
                  {t('trackConvert.menu')}
                </Button>
              ) : null}
            </>
          ) : (
            <Button variant="secondary" onClick={() => onLocate(track)}>
              {t('library:trackInspector.locateFile')}
            </Button>
          )}
          <Button
            variant="text"
            intent="danger"
            onClick={() => onRemove(track)}
          >
            {t('library:trackInspector.remove')}
          </Button>
          <Dialog.Close>{t('library:trackInspector.close')}</Dialog.Close>
        </Dialog.Actions>
      ) : null}
    </Dialog.Root>
  );
}
