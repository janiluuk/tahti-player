import { PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { useRadioBrowserStore } from '../../stores/radioBrowserStore';
import { RadioBrowserDirectoryCard } from '../plugin-store/radio-category/RadioBrowserDirectoryCard';
import { ConfigureDialogHost } from '../plugin-store/shared';

/** Radio station row toolbar: Add station opens the Radio Browser add-on's
 * dialog, which browses the directory and adds a station by its URL. */
export function RadioStationRowActions() {
  const { t } = useTranslation('web');
  const [browseOpen, setBrowseOpen] = useState(false);

  const openBrowse = () => {
    const browser = useRadioBrowserStore.getState();
    if (!browser.enabled) {
      browser.setEnabled(true);
    }
    setBrowseOpen(true);
  };

  return (
    <div className="flex items-center gap-2" data-testid="radio-row-actions">
      <Button size="sm" variant="secondary" onClick={openBrowse}>
        <PlusIcon size={14} aria-hidden />
        <span className="ml-1.5">{t('addStations.addStation')}</span>
      </Button>
      {browseOpen ? (
        <ConfigureDialogHost.Provider
          value={{ onClose: () => setBrowseOpen(false) }}
        >
          <RadioBrowserDirectoryCard />
        </ConfigureDialogHost.Provider>
      ) : null}
    </div>
  );
}
