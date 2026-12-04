import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  ItunesImportDialog,
  type ImportDialogCopy,
} from '../../../components/desktop-library/ItunesImportDialog';
import {
  getNativeLibrary,
  type NativeDjFormat,
} from '../../../lib/nativeLibrary';

const DJ_FORMATS: NativeDjFormat[] = [
  'rekordbox',
  'traktor',
  'serato',
  'engine',
  'playlists',
];

/** Desktop-only: tools for the local library on this computer. */
export function LibrarySettingsPanel() {
  const { t } = useTranslation('web');
  const [itunesOpen, setItunesOpen] = useState(false);
  const [djOpen, setDjOpen] = useState(false);
  // Kept after closing so the dialog keeps its wording while it animates out.
  const [djFormat, setDjFormat] = useState<NativeDjFormat>('rekordbox');
  const library = getNativeLibrary();
  if (!library?.itunesImport) {
    return null;
  }
  const djCopy: Record<NativeDjFormat, ImportDialogCopy> = {
    rekordbox: {
      title: t('djImport.rekordboxTitle'),
      description: t('djImport.rekordboxDescription'),
      choose: t('djImport.rekordboxChoose'),
      chooseAnother: t('djImport.chooseAnother'),
    },
    traktor: {
      title: t('djImport.traktorTitle'),
      description: t('djImport.traktorDescription'),
      choose: t('djImport.traktorChoose'),
      chooseAnother: t('djImport.chooseAnother'),
    },
    serato: {
      title: t('djImport.seratoTitle'),
      description: t('djImport.seratoDescription'),
      choose: t('djImport.seratoChoose'),
      chooseAnother: t('djImport.chooseAnother'),
    },
    engine: {
      title: t('djImport.engineTitle'),
      description: t('djImport.engineDescription'),
      choose: t('djImport.engineChoose'),
      chooseAnother: t('djImport.chooseAnother'),
    },
    playlists: {
      title: t('djImport.playlistsTitle'),
      description: t('djImport.playlistsDescription'),
      choose: t('djImport.playlistsChoose'),
      chooseAnother: t('djImport.chooseAnother'),
      chooseFolder: t('djImport.playlistsChooseFolder'),
    },
  };
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <section className="flex flex-col items-start gap-2">
        <h2 className="text-base font-semibold">
          {t('itunesImport.importItunesLibrary')}
        </h2>
        <p className="text-foreground-secondary text-sm">
          {t('settings.libraryImportItunesHint')}
        </p>
        <Button variant="secondary" onClick={() => setItunesOpen(true)}>
          {t('itunesImport.importItunesLibrary')}
        </Button>
      </section>
      <ItunesImportDialog
        isOpen={itunesOpen}
        onClose={() => setItunesOpen(false)}
        itunesImport={library.itunesImport}
        pickFolder={library.catalog.pickFolder}
        onImported={() => undefined}
      />
      {library.djImport ? (
        <>
          <section className="flex flex-col items-start gap-2">
            <h2 className="text-base font-semibold">
              {t('djImport.sectionTitle')}
            </h2>
            <p className="text-foreground-secondary text-sm">
              {t('djImport.sectionHint')}
            </p>
            <div className="flex flex-wrap gap-2">
              {DJ_FORMATS.map((format) => (
                <Button
                  key={format}
                  variant="secondary"
                  onClick={() => {
                    setDjFormat(format);
                    setDjOpen(true);
                  }}
                >
                  {djCopy[format].title}
                </Button>
              ))}
            </div>
          </section>
          <ItunesImportDialog
            isOpen={djOpen}
            onClose={() => setDjOpen(false)}
            itunesImport={library.djImport[djFormat]}
            pickFolder={library.catalog.pickFolder}
            onImported={() => undefined}
            copy={djCopy[djFormat]}
          />
        </>
      ) : null}
    </div>
  );
}
