import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { ItunesImportDialog } from '../../../components/desktop-library/ItunesImportDialog';
import { getNativeLibrary } from '../../../lib/nativeLibrary';

/** Desktop-only: tools for the local library on this computer. */
export function LibrarySettingsPanel() {
  const { t } = useTranslation('web');
  const [itunesOpen, setItunesOpen] = useState(false);
  const library = getNativeLibrary();
  if (!library?.itunesImport) {
    return null;
  }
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
    </div>
  );
}
